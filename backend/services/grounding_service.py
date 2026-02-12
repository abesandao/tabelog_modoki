"""Gemini Grounding（Google検索）で店舗情報を取得。Google Maps API不要。"""

import re
from urllib.parse import quote

from config import has_gemini_key

# 無料のマップ検索URL（APIキー不要）
def get_map_search_url(store_name: str, address: str = "") -> str:
    """APIキー不要のマップ検索URL（短く汎用的な形式）"""
    q = (store_name + " " + address).strip() or store_name or "店舗"
    return f"https://maps.google.com/?q={quote(q)}"


def fetch_store_info_via_grounding(store_name: str) -> dict | None:
    """
    Gemini 2.5 Flash の Grounding（Google検索）で店舗情報を取得。
    Returns: {name, address, business_hours_today, popular_menu, review_trends, latest_review, map_url}
    """
    if not has_gemini_key():
        return None

    from config import GEMINI_API_KEY
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=GEMINI_API_KEY)
    grounding_tool = types.Tool(google_search=types.GoogleSearch())
    config = types.GenerateContentConfig(tools=[grounding_tool])

    prompt = f"""Google検索を使って、「{store_name}」について以下の情報を調べて要約してください。

必ず日本語で回答し、以下の形式で出力してください。情報が見つからない項目は「不明」と書いてください。

【正確な住所】
（ここに住所）

【現在の営業時間】
（今日の営業時間。例：10:00〜20:00）

【人気メニュー】
（人気のメニューや料理を2〜3つ）

【クチコミの傾向】
（よく言及されているポイントを簡潔に）

【代表的なクチコミ例】
（1件、短く引用）

【Instagram公式アカウント】
（Instagramの完全なURL。例：https://www.instagram.com/店舗名/ な場合のみ記載。見つからない場合は「不明」）
"""

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=config,
        )
        text = response.text or ""
    except Exception:
        return None

    # パース
    def extract_section(key: str) -> str:
        patterns = [
            rf"【{key}】\s*\n(.*?)(?=【|$)",
            rf"【{key}】\s*(.*?)(?=【|$)",
        ]
        for p in patterns:
            m = re.search(p, text, re.DOTALL)
            if m:
                return m.group(1).strip() or "不明"
        return "不明"

    address = extract_section("正確な住所")
    hours = extract_section("現在の営業時間")
    menu = extract_section("人気メニュー")
    trends = extract_section("クチコミの傾向")
    review = extract_section("代表的なクチコミ例")
    instagram_url = extract_section("Instagram公式アカウント")

    # Instagram URLの正規化（不明や不正な形式を除外）
    if instagram_url == "不明" or not instagram_url.strip():
        instagram_url = ""
    elif not instagram_url.startswith("http"):
        instagram_url = f"https://www.instagram.com/{instagram_url.strip().strip('/')}/" if instagram_url.strip() else ""

    return {
        "name": store_name,
        "address": address if address != "不明" else "",
        "business_hours_today": hours if hours != "不明" else "営業時間情報なし",
        "popular_menu": menu if menu != "不明" else "",
        "review_trends": trends if trends != "不明" else "",
        "latest_review": review if review != "不明" else "",
        "map_url": get_map_search_url(store_name, address if address != "不明" else ""),
        "instagram_url": instagram_url.strip() if instagram_url and instagram_url.startswith("http") else "",
    }


def generate_sns_posts_with_grounding(
    store_info: dict,
    ai_cameraman_advice: str = "",
) -> tuple[str, str, str]:
    """
    Groundingで取得した店舗情報を元にSNS投稿文を生成。
    Returns: (google_map_post, instagram_post, line_post)
    """
    name = store_info.get("name", "お店")
    address = store_info.get("address", "")
    hours = store_info.get("business_hours_today", "")
    menu = store_info.get("popular_menu", "")
    review = store_info.get("latest_review", "")
    trends = store_info.get("review_trends", "")
    map_url = store_info.get("map_url", get_map_search_url(name, address))

    hours_text = f"今日の営業は{hours}です！" if hours and "営業時間" not in hours else "本日も営業中です！"
    review_text = f"「{review}」という嬉しいお声をいただきました！" if review else ""
    menu_text = f"人気メニューは{menu}です。" if menu else ""

    google_map = f"""【{name}】

{hours_text}
{review_text}
{menu_text}

📍 マップで確認する: {map_url}

地域の皆様のお越しを心よりお待ちしております。"""

    instagram = f"""✨ {name} ✨

{hours_text}
{review_text}
{menu_text}

📍 {map_url}

#地域グルメ #地元 #{name.replace(" ", "")}"""

    line = f"""こんにちは！{name}です。

{hours_text}
{review_text}
{menu_text}

📍 マップで確認: {map_url}

ぜひ遊びに来てくださいね😊"""

    return google_map.strip(), instagram.strip(), line.strip()
