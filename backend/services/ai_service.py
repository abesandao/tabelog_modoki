"""Gemini API for image analysis and content generation."""

from pathlib import Path

from config import has_gemini_key

# Lazy import to avoid error when key is not set
_genai = None


def _get_genai():
    global _genai
    if _genai is None:
        import google.generativeai as genai
        from config import GEMINI_API_KEY
        genai.configure(api_key=GEMINI_API_KEY)
        _genai = genai
    return _genai


def analyze_image_and_generate(
    image_path: str,
    store_name: str = "",
    address: str = "",
    business_hours: str = "",
    latest_review: str = "",
    map_url: str = "",
    popular_menu: str = "",
) -> tuple[str, str, str, str]:
    """
    Geminiで画像解析し、AIアドバイスと3つの投稿文を生成。
    Returns: (ai_advice, google_map_post, instagram_post, line_post)
    """
    if not has_gemini_key():
        raise ValueError("GEMINI_API_KEY is not set")

    genai = _get_genai()
    model = genai.GenerativeModel("gemini-2.5-flash")

    path = Path(image_path)
    if not path.exists():
        raise FileNotFoundError(f"Image not found: {image_path}")

    # 画像をFile APIでアップロード
    genai = _get_genai()
    uploaded = genai.upload_file(path=str(path))

    store_context = ""
    if store_name or address or business_hours or latest_review:
        store_context = f"""
【店舗情報（あれば投稿に反映）】
- 店名: {store_name or "不明"}
- 住所: {address or "不明"}
- 営業時間: {business_hours or "不明"}
- 人気メニュー: {popular_menu or "なし"}
- 最新クチコミ: {latest_review or "なし"}
- マップで確認する用リンク（必ず含める）: {map_url or "なし"}
"""

    prompt = f"""あなたは「AIカメラマン」と「SNS運用のプロ」です。

この写真を見て、以下の2つを出力してください。

## 1. AIカメラマンのワンポイント助言（50字程度）
写真の撮り方について、親しみやすく励ますようなアドバイスを1つ。例：「光の入り方が綺麗です！次はもう少し左から撮るとさらに美味しそうに見えますよ」
{store_context}

## 2. 3つのSNS用投稿文

店舗情報がある場合は「今日の営業は〇時までです！」「〇〇という嬉しいクチコミをいただきました！」などを自然に組み込んでください。

### Googleマップ用
地域検索（SEO）を意識した、信頼感のある文章。150字程度。マップリンクがある場合は「📍 マップで確認する: （URL）」の形式で文末に含める。

### Instagram用
絵文字とハッシュタグを駆使した、映える文章。100字程度。#地域グルメ など適切なハッシュタグを3つ程度。

### 公式LINE用
既存客に「今から行こう」と思わせる、親しみのある文章。100字程度。

---
出力形式（この通りに出力してください）:
【AIアドバイス】
（ここにアドバイス）

【Googleマップ】
（ここに投稿文）

【Instagram】
（ここに投稿文）

【LINE】
（ここに投稿文）
"""

    response = model.generate_content([uploaded, prompt])
    text = response.text

    # パース
    parts = {"advice": "", "google_map": "", "instagram": "", "line": ""}
    current = None
    for line in text.split("\n"):
        if "【AIアドバイス】" in line:
            current = "advice"
        elif "【Googleマップ】" in line:
            current = "google_map"
        elif "【Instagram】" in line:
            current = "instagram"
        elif "【LINE】" in line:
            current = "line"
        elif current and line.strip():
            if not line.startswith("【"):
                parts[current] += line.strip() + "\n"

    advice = parts["advice"].strip() or "とっても素敵な写真ですね！このまま投稿してください。"
    google_map = parts["google_map"].strip() or "地域の皆様のお越しを心よりお待ちしております。"
    instagram = parts["instagram"].strip() or "本日も営業中です！#地域グルメ"
    line = parts["line"].strip() or "ぜひ遊びに来てくださいね😊"

    return advice, google_map, instagram, line
