# Local-SNS Master Backend (Simulation Mode)

FastAPI シミュレーション・モード。外部APIを使用せず、全てのフローが完結します。

## セットアップ

```bash
cd backend
pip install -r requirements.txt
```

## 起動

```bash
uvicorn main:app --reload --port 8001
```

- API: http://localhost:8001
- OpenAPI: http://localhost:8001/docs

## エンドポイント

| メソッド | パス | 説明 |
|----------|------|------|
| POST | `/api/upload` | 画像アップロード、job_id 発行 |
| POST | `/api/generate/{job_id}` | 生成開始（BackgroundTasks） |
| GET | `/api/jobs/{job_id}` | ジョブステータス・結果取得 |
| GET | `/api/jobs/{job_id}/image` | アップロード画像の取得 |
| GET | `/api/weather_advice` | 天気・投稿ヒント |

## 処理ステップ（擬似）

1. analyzing_image (2秒) - AIが写真を分析中
2. fetching_map_data (2秒) - Googleマップから店舗情報を取得中
3. generating_content (3秒) - SNS投稿文を執筆中
4. completed - 完了
