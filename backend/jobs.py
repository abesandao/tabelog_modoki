"""In-memory job storage and mock data."""

import uuid
from typing import Optional

from models import JobResult, JobStatus, JobStatusResponse, MapInfo, GeneratedPosts


# Global in-memory job storage
jobs: dict[str, dict] = {}

# Step definitions for progress display
STEPS = [
    {
        "id": "analyzing_image",
        "label": "AIが写真を分析中",
        "status_key": JobStatus.ANALYZING_IMAGE,
    },
    {
        "id": "fetching_map_data",
        "label": "店舗情報を取得中",
        "status_key": JobStatus.FETCHING_MAP_DATA,
    },
    {
        "id": "generating_content",
        "label": "SNS投稿文を執筆中",
        "status_key": JobStatus.GENERATING_CONTENT,
    },
]


def create_job(image_path: str, job_id: str | None = None) -> str:
    """Create a new job. Pass job_id if pre-generated."""
    rid = job_id or str(uuid.uuid4())
    jobs[rid] = {
        "job_id": rid,
        "image_path": image_path,
        "status": JobStatus.PENDING,
        "current_step": None,
        "progress_message": "",
        "result": None,
    }
    return rid


def get_job(job_id: str) -> Optional[dict]:
    """Get job by ID."""
    return jobs.get(job_id)


def update_job_status(
    job_id: str,
    status: JobStatus,
    current_step: Optional[str] = None,
    progress_message: str = "",
    result: Optional[JobResult] = None,
) -> None:
    """Update job status."""
    if job_id in jobs:
        jobs[job_id]["status"] = status
        jobs[job_id]["current_step"] = current_step
        jobs[job_id]["progress_message"] = progress_message
        if result is not None:
            jobs[job_id]["result"] = result


def build_status_response(job: dict) -> JobStatusResponse:
    """Build JobStatusResponse from job dict."""
    from models import StepInfo

    status = job["status"]
    current_step = job.get("current_step")
    progress_message = job.get("progress_message", "")

    steps = []
    current_step_index = next(
        (i for i, s in enumerate(STEPS) if s["id"] == current_step), -1
    )
    for i, step in enumerate(STEPS):
        if status == JobStatus.COMPLETED or status == JobStatus.FAILED:
            step_status = JobStatus.COMPLETED
        elif current_step == step["id"]:
            step_status = step["status_key"]
        elif i < current_step_index:
            step_status = JobStatus.COMPLETED
        else:
            step_status = JobStatus.PENDING

        steps.append(
            StepInfo(
                id=step["id"],
                label=step["label"],
                status=step_status,
                message=progress_message if step["id"] == current_step else "",
            )
        )

    return JobStatusResponse(
        job_id=job["job_id"],
        status=status,
        current_step=current_step,
        progress_message=progress_message,
        result=job.get("result"),
        steps=steps,
    )


def get_mock_result(store_name: str = "お店", address: str = "") -> JobResult:
    """Generate mock completed result."""
    from urllib.parse import quote
    q = f"{store_name or '店舗'} {address}".strip() or "店舗"
    map_url = f"https://maps.google.com/?q={quote(q)}"
    return JobResult(
        map_info=MapInfo(
            address="〒123-4567 東京都渋谷区〇〇 1-2-3",
            business_hours_today="10:00〜20:00",
            latest_review="ここのオムライス最高でした！",
            map_url=map_url,
            instagram_url="",
        ),
        generated_posts=GeneratedPosts(
            google_map="【お店の名前】\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\n地域の皆様のお越しを心よりお待ちしております。",
            instagram="✨ 本日の一品 ✨\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\n#地域グルメ #地元グルメ #お店の写真",
            line="こんにちは！お店です。\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\nぜひ遊びに来てくださいね😊",
        ),
        ai_cameraman_advice="光の入り方が綺麗です！次はもう少し左から撮るとさらに美味しそうに見えますよ。",
    )
