"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useUpload } from "@/contexts/UploadContext";
import { useStore } from "@/contexts/StoreContext";
import { useJob } from "@/contexts/JobContext";
import { useStoreInput } from "@/contexts/StoreInputContext";
import { useRecentPosts } from "@/contexts/RecentPostsContext";
import Link from "next/link";
import { motion } from "framer-motion";
import CopyButton from "@/components/CopyButton";
import { getJobImageUrl } from "@/lib/api";

function generatePostsFromStore(storeInfo: {
  name: string;
  businessHours: string;
  latestReview: string;
} | null): { google_map: string; instagram: string; line: string } {
  const hoursText = storeInfo
    ? `今日の営業は${storeInfo.businessHours.match(/\d+時まで/)?.[0] ?? "20時まで"}です！`
    : "本日も営業中です！";
  const reviewText = storeInfo
    ? `「${storeInfo.latestReview}」という嬉しいクチコミをいただきました！`
    : "";

  return {
    google_map: `【${storeInfo?.name || "お店"}】\n\n${hoursText}\n${reviewText ? reviewText + "\n\n" : ""}地域の皆様のお越しを心よりお待ちしております。`,
    instagram: `✨ ${storeInfo?.name || "お店"} ✨\n\n${hoursText}\n${reviewText ? reviewText + "\n\n" : ""}#地域グルメ #地元カフェ #お店の写真`,
    line: `こんにちは！${storeInfo?.name || "お店"}です。\n\n${hoursText}\n${reviewText ? reviewText + "\n\n" : ""}ぜひ遊びに来てくださいね😊`,
  };
}

export default function PreviewPage() {
  const router = useRouter();
  const { imageUrl } = useUpload();
  const { storeInfo } = useStore();
  const { jobId, apiResult } = useJob();
  const { storeInput } = useStoreInput();
  const { addRecentPost, viewingPost, setViewingPost } = useRecentPosts();

  // 最近の投稿からの閲覧時は viewingPost を使用
  const effectiveResult = viewingPost?.result ?? apiResult;

  useEffect(() => {
    if (!jobId && !imageUrl && !viewingPost) router.replace("/");
  }, [imageUrl, jobId, viewingPost, router]);

  // 新規完了時に最近の投稿へ追加（1回だけ）
  const addedRef = useRef<string | null>(null);
  useEffect(() => {
    if (apiResult && jobId && !viewingPost && addedRef.current !== jobId) {
      addedRef.current = jobId;
      addRecentPost({
        job_id: jobId,
        store_name: storeInput.storeName.trim() || "お店",
        result: apiResult,
        instagram_url: apiResult.map_info?.instagram_url,
      });
    }
  }, [apiResult, jobId, storeInput.storeName, addRecentPost, viewingPost]);

  const imageSrc =
    imageUrl ||
    (jobId ? getJobImageUrl(jobId) : null) ||
    (viewingPost ? getJobImageUrl(viewingPost.job_id) : null);
  const posts = effectiveResult
    ? effectiveResult.generated_posts
    : generatePostsFromStore(storeInfo);
  const instagramUrl = effectiveResult?.map_info?.instagram_url;

  if (!jobId && !imageUrl && !viewingPost) return null;

  return (
    <div className="min-h-screen pb-24 flex flex-col">
      <header className="sticky top-0 z-40 bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]">
        <div className="flex items-center justify-between h-14 px-4">
          <Link
            href="/"
            className="text-[var(--primary)] text-lg font-medium touch-manipulation"
          >
            ← 戻る
          </Link>
          <h1 className="text-base font-bold text-[var(--foreground)]">
            投稿プレビュー
          </h1>
          <div className="w-14" />
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          {imageSrc && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-center"
            >
              <div className="aspect-square max-w-[200px] overflow-hidden rounded-2xl border-2 border-[var(--border)] shadow-lg">
                <img
                  src={imageSrc}
                  alt="投稿写真"
                  className="w-full h-full object-cover"
                />
              </div>
            </motion.div>
          )}

          {instagramUrl && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-4 bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-2xl border border-purple-200"
            >
              <span className="text-2xl">📸</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--foreground)]">
                  このお店のInstagram
                </p>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary)] font-medium text-sm truncate block hover:underline"
                >
                  {instagramUrl}
                </a>
              </div>
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-[var(--primary)] text-white text-sm font-medium shrink-0"
              >
                開く
              </a>
            </motion.div>
          )}

          {[
            {
              id: "map",
              title: "マップ用",
              icon: "📍",
              channel: "google_map" as const,
            },
            {
              id: "instagram",
              title: "Instagram",
              icon: "📸",
              channel: "instagram" as const,
            },
            {
              id: "line",
              title: "公式LINE",
              icon: "💬",
              channel: "line" as const,
            },
          ].map((item, index) => {
            const text = posts[item.channel];

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden"
              >
                <div className="flex items-center gap-2 p-4 border-b border-[var(--border)]">
                  <span className="text-2xl">{item.icon}</span>
                  <h2 className="text-lg font-bold text-[var(--foreground)]">
                    {item.title}
                  </h2>
                </div>
                <div className="p-4 space-y-4">
                  <div className="bg-[var(--background)] rounded-xl p-4 text-[var(--foreground)] text-base leading-relaxed whitespace-pre-wrap">
                    {text}
                  </div>
                  <CopyButton text={text} label="コピー" />
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </main>
    </div>
  );
}
