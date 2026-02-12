# Local-SNS Master

地域密着型店舗・SNS運用代行ツール。写真1枚でGoogleマップ・Instagram・公式LINEの3つのSNSへ投稿できるワンストップ体験を提供します。

## 技術スタック

- **Frontend**: Next.js 16 (App Router) / Tailwind CSS / Framer Motion
- **Backend**: FastAPI + **Gemini 2.5 Flash（Grounding）**
- **Google Maps API 不要**: Gemini の検索機能（Grounding）で店舗情報を取得

## 起動方法

### 1. バックエンド

```bash
cd backend
pip install -r requirements.txt
```

**APIキーを設定する場合**（GEMINI_API_KEY のみ。クレジットカード不要）:

```bash
copy .env.example .env
# .env に GEMINI_API_KEY を設定
# https://aistudio.google.com/apikey で無料取得
# Google Maps API は不要。Gemini Grounding で店舗情報を検索します
```

```bash
uvicorn main:app --reload --port 8000
```

### 2. フロントエンド

```bash
npm install
npm run dev
```

- フロント: http://localhost:3000
- バックエンドAPI: http://localhost:8000
- APIドキュメント: http://localhost:8000/docs

## エンドポイント

| メソッド | パス | 説明 |
|----------|------|------|
| POST | `/api/upload` | 画像アップロード、job_id 発行 |
| POST | `/api/generate/{job_id}` | 生成開始（BackgroundTasks） |
| GET | `/api/jobs/{job_id}` | ジョブステータス・結果取得 |
| GET | `/api/jobs/{job_id}/image` | アップロード画像の取得 |
| GET | `/api/weather_advice` | 天気・投稿ヒント |
