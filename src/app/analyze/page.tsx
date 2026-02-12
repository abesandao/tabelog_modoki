"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useUpload } from "@/contexts/UploadContext";
import { useJob } from "@/contexts/JobContext";
import {
  getJobStatus,
  getJobImageUrl,
  startGeneration,
  skipGeneration,
  getMockResult,
  checkHealth,
  type JobStatusResponse,
} from "@/lib/api";
import { useStoreInput } from "@/contexts/StoreInputContext";
import { useRecentPosts } from "@/contexts/RecentPostsContext";

export default function AnalyzePage() {
  const router = useRouter();
  const { imageUrl } = useUpload();
  const { jobId, setApiResult, clearJob } = useJob();
  const { storeInput } = useStoreInput();
  const { setViewingPost } = useRecentPosts();
  const [status, setStatus] = useState<JobStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSkipButton, setShowSkipButton] = useState(false);
  const [skipLoading, setSkipLoading] = useState(false);
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (!jobId) {
      router.replace("/");
      return;
    }

    let cancelled = false;

    async function run() {
      // 初回: API接続確認
      const ok = await checkHealth();
      if (!cancelled) setApiConnected(ok);
      if (!ok && !cancelled) {
        setError("バックエンドに接続できません。uvicorn が起動しているか確認してください。");
        return;
      }

      try {
        await startGeneration(jobId!, {
          store_name: storeInput.storeName.trim() || undefined,
          prefecture: storeInput.prefecture || undefined,
          city: storeInput.city || undefined,
        });
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "";
          if (msg.toLowerCase().includes("already") || msg.includes("処理中") || msg.includes("transcribing")) {
            // 既に処理中→そのままポーリングへ
          } else {
            setError(
              msg.includes("ジョブが見つかりません")
                ? "ジョブが失われました。もう一度写真をアップロードしてください。"
                : msg.includes("Failed to fetch") || msg.includes("NetworkError")
                  ? "バックエンドに接続できません。バックエンドが起動しているか確認してください。"
                  : `生成の開始に失敗しました。${msg ? `（${msg}）` : ""}`
            );
            return;
          }
        } else {
          return;
        }
      }

      const poll = async () => {
        if (cancelled) return;
        try {
          const res = await getJobStatus(jobId!);
          if (cancelled) return;
          setStatus(res);
          setPollCount((c) => c + 1);
          if (res.status === "completed" && res.result) {
            setApiResult(res.result);
            return;
          }
          if (res.status !== "failed") {
            setTimeout(poll, 800);
          }
        } catch {
          if (!cancelled) setError("ステータスの取得に失敗しました");
        }
      };
      poll();
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [jobId, router, setApiResult, storeInput.storeName, storeInput.prefecture, storeInput.city]);

  // 30秒経過しても完了していない場合、スキップボタンを表示
  useEffect(() => {
    if (!jobId || status?.status === "completed") return;
    const t = setTimeout(() => setShowSkipButton(true), 30000);
    return () => clearTimeout(t);
  }, [jobId, status?.status]);

  const imageSrc = imageUrl || (jobId ? getJobImageUrl(jobId) : null);
  const currentStep = status?.steps?.find((s) => s.message)?.label ?? status?.progress_message;
  const isComplete = status?.status === "completed";

  if (!jobId && !imageUrl) return null;

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      <header className="sticky top-0 z-40 bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]">
        <div className="flex items-center h-14 px-4">
          <Link
            href="/"
            className="text-[var(--primary)] text-lg font-medium touch-manipulation"
          >
            ← 戻る
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 overflow-auto">
        {error && (
          <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-xl space-y-3">
            <p>{error}</p>
            {(error.includes("ジョブが失われました") || error.includes("ジョブが見つかりません")) && (
              <Link
                href="/"
                onClick={() => clearJob()}
                className="inline-block px-6 py-3 bg-[var(--primary)] text-white font-semibold rounded-xl"
              >
                トップに戻って写真を再アップロード
              </Link>
            )}
          </div>
        )}

        {/* API接続状態インジケーター */}
        {!isComplete && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-4 rounded-xl border-2 flex items-center justify-between gap-4"
            style={{
              backgroundColor:
                apiConnected === null
                  ? "rgb(254 249 195)"
                  : apiConnected
                    ? "rgb(220 252 231)"
                    : "rgb(254 226 226)",
              borderColor:
                apiConnected === null
                  ? "rgb(234 179 8)"
                  : apiConnected
                    ? "rgb(34 197 94)"
                    : "rgb(239 68 68)",
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-3 h-3 rounded-full ${
                  apiConnected === null
                    ? "bg-yellow-500 animate-pulse"
                    : apiConnected
                      ? "bg-green-500 animate-pulse"
                      : "bg-red-500"
                }`}
              />
              <span className="font-semibold text-[var(--foreground)]">
                {apiConnected === null
                  ? "API接続を確認しています…"
                  : apiConnected
                    ? "API応答中"
                    : "API未接続"}
              </span>
            </div>
            {apiConnected && pollCount > 0 && (
              <span className="text-sm text-[var(--secondary)]">
                {pollCount}回目の更新
              </span>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {!isComplete ? (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              {/* 画像プレビュー + AIアドバイス */}
              <div className="flex flex-col md:flex-row gap-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4 }}
                  className="flex-shrink-0"
                >
                  <div className="aspect-square max-w-[200px] overflow-hidden rounded-2xl border-2 border-[var(--border)] shadow-lg">
                    {imageSrc && (
                      <img
                        src={imageSrc}
                        alt="アップロードした写真"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  className="flex-1 min-w-0"
                >
                  <div className="bg-gradient-to-br from-[var(--primary)]/10 to-[var(--accent)]/10 rounded-2xl p-5 border border-[var(--primary)]/20">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-2xl">📸</span>
                      <h2 className="text-lg font-bold text-[var(--foreground)]">
                        AIカメラマンのワンポイント助言
                      </h2>
                    </div>
                    <p className="text-[var(--foreground)] text-base leading-relaxed">
                      {status?.result?.ai_cameraman_advice ??
                        "光の入り方が綺麗です！次はもう少し左から撮るとさらに美味しそうに見えますよ。"}
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* プログレスバー（APIステップ）－常に3段階表示 */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="space-y-3"
              >
                {(status?.steps?.length ? status.steps : [
                  { id: "analyzing_image", label: "AIが写真を分析中", status: "pending", message: "" },
                  { id: "fetching_map_data", label: "店舗情報を取得中", status: "pending", message: "" },
                  { id: "generating_content", label: "SNS投稿文を執筆中", status: "pending", message: "" },
                ]).map((step, i) => (
                  <motion.div
                    key={step.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`flex items-center gap-3 p-3 rounded-xl border ${
                      step.status === "completed"
                        ? "bg-[var(--accent)]/10 border-[var(--accent)]/30"
                        : step.status !== "pending"
                          ? "bg-[var(--primary)]/10 border-[var(--primary)]/30"
                          : "bg-white border-[var(--border)]"
                    }`}
                  >
                    <span className="text-xl">
                      {step.status === "completed" ? "✅" : step.status !== "pending" ? "⏳" : "○"}
                    </span>
                    <span className="text-base font-medium text-[var(--foreground)]">
                      {step.label}
                    </span>
                    {step.message && (
                      <span className="text-sm text-[var(--secondary)] ml-auto">
                        {step.message}
                      </span>
                    )}
                  </motion.div>
                  ))}
              </motion.div>

              {/* ローテーションメッセージ */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="flex flex-col items-center justify-center gap-4 py-4"
              >
                <div className="flex items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 rounded-full border-2 border-[var(--primary)] border-t-transparent"
                  />
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={currentStep || "waiting"}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.3 }}
                      className="text-[var(--secondary)] text-lg font-medium"
                    >
                      {currentStep || "処理を開始しています…"}
                    </motion.p>
                  </AnimatePresence>
                </div>
                {showSkipButton && (
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={async () => {
                      if (!jobId || skipLoading) return;
                      setSkipLoading(true);
                      setError(null);
                      try {
                        const res = await skipGeneration(jobId, {
                          store_name: storeInput.storeName.trim() || undefined,
                          prefecture: storeInput.prefecture || undefined,
                          city: storeInput.city || undefined,
                        });
                        if (res.result) {
                          setApiResult(res.result);
                          setStatus(res);
                        }
                      } catch {
                        // API失敗時（バックエンド再起動でジョブ消失など）はローカルモックで進める
                        const addr = [storeInput.prefecture, storeInput.city].filter(Boolean).join(" ");
                        const mock = getMockResult(storeInput.storeName.trim() || undefined, addr);
                        setApiResult(mock);
                        setStatus({
                          job_id: jobId,
                          status: "completed",
                          current_step: null,
                          progress_message: "完了",
                          result: mock,
                          steps: [],
                        });
                      } finally {
                        setSkipLoading(false);
                      }
                    }}
                    disabled={skipLoading}
                    className="px-6 py-3 rounded-xl border-2 border-[var(--border)] bg-white text-[var(--foreground)] font-medium text-base min-h-[48px] touch-manipulation disabled:opacity-50"
                  >
                    {skipLoading ? "処理中…" : "スキップしてモックで表示"}
                  </motion.button>
                )}
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center justify-center min-h-[60vh]"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="w-24 h-24 rounded-full bg-[var(--accent)]/30 flex items-center justify-center mb-6"
              >
                <span className="text-5xl">✅</span>
              </motion.div>
              <h1 className="text-xl font-bold text-[var(--foreground)] mb-2">
                解析完了！
              </h1>
              <p className="text-[var(--secondary)] text-lg mb-8 text-center">
                3つのSNS用の文章を生成しました
              </p>
              <Link
                href="/preview"
                onClick={() => setViewingPost(null)}
                className="inline-block px-8 py-4 bg-[var(--primary)] text-white font-semibold rounded-2xl text-lg min-h-[48px] touch-manipulation"
              >
                投稿を確認する
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
