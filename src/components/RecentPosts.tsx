"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useRecentPosts } from "@/contexts/RecentPostsContext";
import { getJobImageUrl } from "@/lib/api";

export default function RecentPosts() {
  const router = useRouter();
  const { recentPosts, setViewingPost } = useRecentPosts();

  const handleClick = (item: (typeof recentPosts)[0]) => {
    setViewingPost(item);
    router.push("/preview");
  };

  if (recentPosts.length === 0) {
    return (
      <section className="px-4 py-6" aria-labelledby="recent-posts-heading">
        <h2
          id="recent-posts-heading"
          className="text-lg font-semibold text-[var(--foreground)] mb-4"
        >
          最近の投稿
        </h2>
        <div className="py-8 text-center">
          <p className="text-[var(--secondary)] text-base">
            投稿がありません
          </p>
          <p className="text-[var(--secondary)] text-sm mt-1">
            写真をアップロードして生成するとここに表示されます
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 py-6" aria-labelledby="recent-posts-heading">
      <h2
        id="recent-posts-heading"
        className="text-lg font-semibold text-[var(--foreground)] mb-4"
      >
        最近の投稿
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {recentPosts.map((post, index) => (
          <motion.button
            key={post.job_id}
            type="button"
            onClick={() => handleClick(post)}
            className="flex-shrink-0 w-[130px] rounded-xl overflow-hidden bg-white border border-[var(--border)] shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:ring-offset-2 text-left"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            whileTap={{ scale: 0.98 }}
            aria-label={`${post.date}の投稿（${post.store_name}）を確認`}
          >
            <div className="aspect-[3/4] bg-gradient-to-br from-[var(--primary)]/30 to-[var(--secondary)]/30 flex items-center justify-center overflow-hidden relative">
              <img
                src={getJobImageUrl(post.job_id)}
                alt={`${post.store_name}の投稿`}
                className="w-full h-full object-cover"
                onError={(e) => {
                  const el = e.target as HTMLImageElement;
                  el.style.display = "none";
                  const fallback = el.parentElement?.querySelector(".recent-post-fallback");
                  if (fallback) fallback.classList.remove("hidden");
                }}
              />
              <span className="recent-post-fallback hidden absolute text-4xl">📷</span>
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-[var(--foreground)] truncate">
                {post.store_name}
              </p>
              <p className="text-xs text-[var(--secondary)] mt-0.5">
                {post.date} ・ 3件投稿済み
              </p>
              {post.instagram_url && (
                <p className="text-xs text-purple-600 mt-1 flex items-center gap-1">
                  <span>📸</span> Instagramあり
                </p>
              )}
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
