/** API client for Local-SNS Master backend (simulation mode) */

// 同一オリジン経由（Next.jsのrewriteで /api -> バックエンドへプロキシ）
const API_BASE = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? "" : "http://127.0.0.1:8001");

export interface UploadResponse {
  job_id: string;
  image_path: string;
  message: string;
}

export interface JobStatusResponse {
  job_id: string;
  status: "pending" | "analyzing_image" | "fetching_map_data" | "generating_content" | "completed" | "failed";
  current_step: string | null;
  progress_message: string;
  result: JobResult | null;
  steps: StepInfo[];
}

export interface StepInfo {
  id: string;
  label: string;
  status: string;
  message: string;
}

export interface JobResult {
  map_info: {
    address: string;
    business_hours_today: string;
    latest_review: string;
    map_url?: string;
    instagram_url?: string;
  };
  generated_posts: { google_map: string; instagram: string; line: string };
  ai_cameraman_advice: string;
}

/** スキップAPI失敗時に使うローカルモック結果 */
export function getMockResult(storeName: string = "お店", address: string = ""): JobResult {
  const q = `${storeName || "お店"} ${address}`.trim() || "お店";
  const encoded = encodeURIComponent(q);
  const mapUrl = `https://maps.google.com/?q=${encoded}`;
  return {
    map_info: {
      address: "〒123-4567 東京都渋谷区〇〇 1-2-3",
      business_hours_today: "10:00〜20:00",
      latest_review: "ここのオムライス最高でした！",
      map_url: mapUrl,
      instagram_url: "",
    },
    generated_posts: {
      google_map:
        "【お店の名前】\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\n地域の皆様のお越しを心よりお待ちしております。",
      instagram:
        "✨ 本日の一品 ✨\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\n#地域グルメ #地元グルメ #お店の写真",
      line: "こんにちは！お店です。\n\n今日の営業は20時までです！\n「ここのオムライス最高でした！」という嬉しいクチコミをいただきました！\n\nぜひ遊びに来てくださいね😊",
    },
    ai_cameraman_advice: "光の入り方が綺麗です！次はもう少し左から撮るとさらに美味しそうに見えますよ。",
  };
}

export interface WeatherAdviceResponse {
  weather: string;
  temperature: number;
  advice: string;
}

export async function uploadImage(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error("アップロードに失敗しました");
  return res.json();
}

export interface GenerateParams {
  store_name?: string;
  prefecture?: string;
  city?: string;
}

export async function startGeneration(jobId: string, params?: GenerateParams | string): Promise<void> {
  const body =
    typeof params === "string"
      ? { store_name: params, prefecture: "", city: "" }
      : {
          store_name: params?.store_name || "",
          prefecture: params?.prefecture || "",
          city: params?.city || "",
        };
  const res = await fetch(`${API_BASE}/api/generate/${jobId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  // 200, 202: 成功。409等「既に処理中」もポーリングを続行するため成功扱い
  if (res.ok || res.status === 202 || res.status === 409) return;
  const err = await res.json().catch(() => ({}));
  const msg = (err as { detail?: string })?.detail || `ステータス: ${res.status}`;
  throw new Error(msg);
}

export async function searchStore(query: string): Promise<StoreInfo | null> {
  const res = await fetch(`${API_BASE}/api/stores/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data || null;
}

export interface StoreInfo {
  name: string;
  address: string;
  business_hours_today: string;
  latest_review: string;
}

export async function checkHealth(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`${API_BASE}/api/health`, { signal: ctrl.signal });
    clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}`);
  if (!res.ok) throw new Error("ジョブの取得に失敗しました");
  return res.json();
}

export async function skipGeneration(jobId: string, params?: GenerateParams | string): Promise<JobStatusResponse> {
  const body =
    typeof params === "string"
      ? { store_name: params, prefecture: "", city: "" }
      : {
          store_name: params?.store_name || "",
          prefecture: params?.prefecture || "",
          city: params?.city || "",
        };
  const res = await fetch(`${API_BASE}/api/jobs/${jobId}/skip`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("スキップに失敗しました");
  return res.json();
}

export function getJobImageUrl(jobId: string): string {
  return `${API_BASE}/api/jobs/${jobId}/image`;
}

export async function getWeatherAdvice(): Promise<WeatherAdviceResponse> {
  const res = await fetch(`${API_BASE}/api/weather_advice`);
  if (!res.ok) throw new Error("天気情報の取得に失敗しました");
  return res.json();
}
