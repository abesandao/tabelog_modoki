"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useStore } from "@/contexts/StoreContext";

export default function Header() {
  const { storeInfo } = useStore();

  return (
    <header className="sticky top-0 z-40 bg-[var(--background)]/95 backdrop-blur-sm border-b border-[var(--border)]">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <span className="text-2xl" aria-hidden>📱</span>
          <h1 className="text-lg font-bold text-[var(--foreground)]">
            Local-SNS Master
          </h1>
        </motion.div>
        <Link
          href="/settings"
          className="flex items-center gap-2 text-[var(--secondary)] hover:text-[var(--primary)] transition-colors touch-manipulation min-h-[48px]"
          aria-label="設定・Googleマップ連携"
        >
          {storeInfo ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-sm font-medium"
            >
              ✅ {storeInfo.name}
            </motion.span>
          ) : (
            <span className="text-sm font-medium">⚙️ 設定</span>
          )}
        </Link>
      </div>
    </header>
  );
}
