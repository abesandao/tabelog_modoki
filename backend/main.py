"""FastAPI backend for Local-SNS Master (Simulation Mode)."""

import logging
from pathlib import Path

# .env を最初に読み込む（config より前）
from dotenv import load_dotenv
load_dotenv(dotenv_path=Path(__file__).resolve().parent / ".env", override=True)

from fastapi import BackgroundTasks, Body, File, HTTPException, UploadFile

logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse

from jobs import (
    build_status_response,
    create_job,
    get_job,
    get_mock_result,
    update_job_status,
)
from models import GenerateRequest, JobStatus, JobStatusResponse, UploadResponse, WeatherAdviceResponse

# Create backend app
from fastapi import FastAPI

app = FastAPI(
    title="Local-SNS Master API",
    description="シミュレーション・モード：外部APIを使用せず全てのフローが完結",
)

# CORS for frontend（開発時は複数ポート対応）
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:3003",
        "http://127.0.0.1:3000", "http://127.0.0.1:3001", "http://127.0.0.1:3002", "http://127.0.0.1:3003",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure uploads directory exists
UPLOADS_DIR = Path(__file__).parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)


@app.get("/")
async def root():
    """APIのルート。正しいURLを示す。"""
    return {
        "message": "Local-SNS Master API",
        "health": "/api/health",
        "docs": "/docs",
    }


@app.get("/api/health")
async def health_check():
    """API動作確認用。フロントから接続テストに使える。"""
    return {"status": "ok", "message": "API is running"}


@app.post("/api/upload", response_model=UploadResponse)
async def upload_image(file: UploadFile = File(...)):
    """Upload image and create job."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="画像ファイルをアップロードしてください")

    import uuid

    contents = await file.read()
    job_id = str(uuid.uuid4())
    ext = Path(file.filename or "image.jpg").suffix or ".jpg"
    image_path = UPLOADS_DIR / f"{job_id}{ext}"
    image_path.write_bytes(contents)
    rel_path = f"uploads/{job_id}{ext}"

    create_job(rel_path, job_id)

    return UploadResponse(
        job_id=job_id,
        image_path=rel_path,
        message="画像をアップロードしました。続いて生成を開始してください。",
    )


def run_generation_steps(job_id: str, store_name: str = "", prefecture: str = "", city: str = ""):
    """Background task: use real APIs when keys exist, else simulate."""
    import time

    from config import has_gemini_key, use_real_apis
    from models import GeneratedPosts, JobResult, MapInfo

    def update(step_id: str, status: JobStatus, message: str):
        update_job_status(
            job_id=job_id,
            status=status,
            current_step=step_id,
            progress_message=message,
        )

    job = get_job(job_id)
    if not job:
        return
    image_path = str(Path(__file__).parent / job["image_path"])

    if use_real_apis():
        try:
            log.info("run_generation_steps start job_id=%s store_name=%s", job_id, store_name)
            map_info = None
            from services.grounding_service import get_map_search_url

            user_address = f"{prefecture} {city}".strip() if (prefecture or city) else ""
            search_query = f"{store_name} {user_address}".strip() if (store_name or user_address) else ""
            if has_gemini_key() and search_query:
                update("fetching_map_data", JobStatus.FETCHING_MAP_DATA, "Google検索で店舗情報を取得中")
                try:
                    from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
                    from services.grounding_service import fetch_store_info_via_grounding
                    with ThreadPoolExecutor(max_workers=1) as ex:
                        future = ex.submit(fetch_store_info_via_grounding, search_query)
                        map_info = future.result(timeout=25)
                except (FuturesTimeoutError, Exception) as e:
                    log.info("grounding skipped: %s", e)
                    map_info = None
                time.sleep(0.3)

            addr = map_info.get("address", "") if map_info else user_address
            map_url = (map_info.get("map_url") if map_info else None) or (get_map_search_url(store_name or "お店", addr or user_address) if (store_name or user_address) else "")

            if has_gemini_key():
                update("analyzing_image", JobStatus.ANALYZING_IMAGE, "AIが写真を分析中")
                time.sleep(0.3)
                update("generating_content", JobStatus.GENERATING_CONTENT, "SNS投稿文を執筆中")
                try:
                    from concurrent.futures import ThreadPoolExecutor, TimeoutError as FuturesTimeoutError
                    from services.ai_service import analyze_image_and_generate
                    hours = map_info.get("business_hours_today", "") if map_info else ""
                    review = map_info.get("latest_review", "") if map_info else ""
                    menu = map_info.get("popular_menu", "") if map_info else ""
                    with ThreadPoolExecutor(max_workers=1) as ex:
                        future = ex.submit(
                            analyze_image_and_generate,
                            image_path,
                            store_name=store_name or (map_info.get("name", "") if map_info else ""),
                            address=addr,
                            business_hours=hours,
                            latest_review=review,
                            map_url=map_url,
                            popular_menu=menu,
                        )
                        try:
                            advice, g_post, i_post, l_post = future.result(timeout=60)
                        except FuturesTimeoutError:
                            log.warning("ai_service timeout after 60s")
                            raise TimeoutError("処理がタイムアウトしました")
                    ig_url = map_info.get("instagram_url", "") if map_info else ""
                    result = JobResult(
                        map_info=MapInfo(
                            address=addr or "〒000-0000 住所情報なし",
                            business_hours_today=hours or "営業時間情報なし",
                            latest_review=review or "クチコミなし",
                            map_url=map_url,
                            instagram_url=ig_url or "",
                        ),
                        generated_posts=GeneratedPosts(google_map=g_post, instagram=i_post, line=l_post),
                        ai_cameraman_advice=advice,
                    )
                except Exception as e:
                    log.warning("ai_service failed, using mock: %s", e)
                    result = get_mock_result(store_name or "お店", user_address)
            else:
                result = get_mock_result(store_name or "お店", user_address)
            update_job_status(job_id=job_id, status=JobStatus.COMPLETED, current_step=None, progress_message="完了", result=result)
            log.info("run_generation_steps completed job_id=%s", job_id)
        except Exception as e:
            log.warning("run_generation_steps failed, using mock: %s", e)
            update_job_status(
                job_id=job_id,
                status=JobStatus.COMPLETED,
                current_step=None,
                progress_message="完了",
                result=get_mock_result(store_name or "お店", user_address),
            )
    else:
        user_address = f"{prefecture} {city}".strip()
        update("analyzing_image", JobStatus.ANALYZING_IMAGE, "AIが写真を分析中")
        time.sleep(2)
        update("fetching_map_data", JobStatus.FETCHING_MAP_DATA, "Google検索で店舗情報を取得中")
        time.sleep(2)
        update("generating_content", JobStatus.GENERATING_CONTENT, "SNS投稿文を執筆中")
        time.sleep(3)
        result = get_mock_result(store_name or "お店", user_address)
        update_job_status(job_id=job_id, status=JobStatus.COMPLETED, current_step=None, progress_message="完了", result=result)


@app.post("/api/generate/{job_id}")
async def start_generation(
    job_id: str,
    background_tasks: BackgroundTasks,
    body: GenerateRequest = Body(default_factory=GenerateRequest),
):
    """Start generation job (async with BackgroundTasks)."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")
    if job["status"] == JobStatus.COMPLETED:
        return JSONResponse(
            content={"message": "既に完了しています", "job_id": job_id},
            status_code=200,
        )
    if job["status"] != JobStatus.PENDING:
        return JSONResponse(
            content={"message": "処理中です", "job_id": job_id},
            status_code=200,
        )

    store_name = (body.store_name or "").strip() if body else ""
    prefecture = (body.prefecture or "").strip() if body else ""
    city = (body.city or "").strip() if body else ""
    background_tasks.add_task(run_generation_steps, job_id, store_name, prefecture, city)

    return JSONResponse(
        content={
            "message": "生成を開始しました。GET /api/jobs/{job_id} で進捗を確認してください。",
            "job_id": job_id,
        },
        status_code=202,
    )


@app.post("/api/jobs/{job_id}/skip", response_model=JobStatusResponse)
async def skip_generation(job_id: str, body: GenerateRequest = Body(default_factory=GenerateRequest)):
    """Skip AI processing and return mock result immediately."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")
    if job["status"] == JobStatus.COMPLETED:
        return build_status_response(job)
    store_name = (body.store_name or "").strip() if body else "お店"
    prefecture = (body.prefecture or "").strip() if body else ""
    city = (body.city or "").strip() if body else ""
    user_address = f"{prefecture} {city}".strip()
    result = get_mock_result(store_name or "お店", user_address)
    update_job_status(job_id=job_id, status=JobStatus.COMPLETED, current_step=None, progress_message="完了", result=result)
    return build_status_response(get_job(job_id))


@app.get("/api/jobs/{job_id}", response_model=JobStatusResponse)
async def get_job_status(job_id: str):
    """Get current job status and result when completed."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")
    return build_status_response(job)


@app.get("/api/jobs/{job_id}/image")
async def get_job_image(job_id: str):
    """Serve uploaded image for a job."""
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="ジョブが見つかりません")
    path = Path(__file__).parent / job["image_path"]
    if not path.exists():
        raise HTTPException(status_code=404, detail="画像が見つかりません")
    return FileResponse(path, media_type="image/jpeg")


@app.get("/api/stores/search")
async def search_store(q: str = ""):
    """Gemini Groundingで店舗情報を取得（GEMINI_API_KEY設定時）。Google Maps API不要。"""
    from config import has_gemini_key
    if not has_gemini_key():
        return None
    from services.grounding_service import fetch_store_info_via_grounding
    info = fetch_store_info_via_grounding(q.strip())
    if not info:
        return None
    return {
        "name": info["name"],
        "address": info["address"],
        "business_hours_today": info["business_hours_today"],
        "latest_review": info["latest_review"],
        "map_url": info.get("map_url", ""),
    }


@app.get("/api/weather_advice", response_model=WeatherAdviceResponse)
async def get_weather_advice():
    """Get today's weather and posting advice."""
    return WeatherAdviceResponse(
        weather="晴れ",
        temperature=25,
        advice="今日は晴れで気温も良いですね！お店の外観やテラス席の写真を載せると、お客様が「今日行きやすい！」と感じますよ。",
    )
