"""Pydantic models for API responses."""

from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class JobStatus(str, Enum):
    """Job processing status."""

    PENDING = "pending"
    ANALYZING_IMAGE = "analyzing_image"
    FETCHING_MAP_DATA = "fetching_map_data"
    GENERATING_CONTENT = "generating_content"
    COMPLETED = "completed"
    FAILED = "failed"


class StepInfo(BaseModel):
    """Single step info for progress display."""

    id: str
    label: str
    status: JobStatus
    message: str = ""


# === Generate ===


class GenerateRequest(BaseModel):
    """Request body for POST /api/generate/{job_id}."""

    store_name: str = Field(default="", description="店舗名（マップ検索に使用）")
    prefecture: str = Field(default="", description="都道府県")
    city: str = Field(default="", description="市区町村")


# === Upload ===


class UploadResponse(BaseModel):
    """Response for POST /api/upload."""

    job_id: str = Field(..., description="Unique job identifier")
    image_path: str = Field(..., description="Saved image path")
    message: str = "画像をアップロードしました。続いて生成を開始してください。"


# === Job Status ===


class MapInfo(BaseModel):
    """Store info (from Grounding or Maps API)."""

    address: str = Field(..., description="Store address")
    business_hours_today: str = Field(..., description="Today's business hours")
    latest_review: str = Field(..., description="Latest review text")
    map_url: str = Field(default="", description="マップで確認する用リンク（API不要）")
    instagram_url: str = Field(default="", description="Instagram公式アカウントURL（あれば）")


class GeneratedPosts(BaseModel):
    """Generated SNS post drafts."""

    google_map: str = Field(..., description="Google Maps post")
    instagram: str = Field(..., description="Instagram post")
    line: str = Field(..., description="Official LINE post")


class JobResult(BaseModel):
    """Completed job result data."""

    map_info: MapInfo = Field(..., description="Store info from map")
    generated_posts: GeneratedPosts = Field(..., description="Generated post drafts")
    ai_cameraman_advice: str = Field(
        ...,
        description="AI cameraman's one-point advice",
    )


class JobStatusResponse(BaseModel):
    """Response for GET /api/jobs/{job_id}."""

    job_id: str
    status: JobStatus
    current_step: Optional[str] = None
    progress_message: str = ""
    result: Optional[JobResult] = None
    steps: list[StepInfo] = Field(default_factory=list)


# === Weather ===


class WeatherAdviceResponse(BaseModel):
    """Response for GET /api/weather_advice."""

    weather: str = Field(..., description="Today's weather")
    temperature: int = Field(..., description="Temperature in Celsius")
    advice: str = Field(..., description="Posting hint based on weather")
