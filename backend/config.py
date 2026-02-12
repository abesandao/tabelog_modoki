"""Configuration from environment variables."""

import os
from pathlib import Path

from dotenv import load_dotenv

# backend/ から .env を読み込む（絶対パスで確実に、BOM対応）
_base = Path(__file__).resolve().parent
_env_path = _base / ".env"
load_dotenv(dotenv_path=_env_path, override=True)

# dotenv が失敗することがあるため、手動パースをフォールバック
def _load_env_manual(*paths: Path):
    vals = {}
    for p in paths:
        if p.exists():
            try:
                for line in p.read_text(encoding="utf-8-sig").splitlines():
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        k, _, v = line.partition("=")
                        vals[k.strip()] = v.strip()
            except Exception:
                pass
    return vals

_manual = _load_env_manual(_base / ".env")
def _get(key: str, default: str = "") -> str:
    v = os.getenv(key) or _manual.get(key, default) or ""
    return (v or "").strip()

GEMINI_API_KEY = _get("GEMINI_API_KEY")


def has_gemini_key() -> bool:
    return bool(GEMINI_API_KEY)


def use_real_apis() -> bool:
    """GEMINI_API_KEYがあれば実APIモード。USE_MOCK_FORCE=1 で強制的にモック使用。"""
    if os.getenv("USE_MOCK_FORCE", "").strip().lower() in ("1", "true", "yes"):
        return False
    return has_gemini_key()
