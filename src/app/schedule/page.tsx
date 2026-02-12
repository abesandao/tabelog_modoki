"use client";

import { motion } from "framer-motion";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";

export default function SchedulePage() {
  return (
    <div className="min-h-screen pb-20 flex flex-col">
      <Header />
      <main className="flex-1 px-4 py-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <span className="text-6xl mb-4 block">📅</span>
          <h2 className="text-xl font-bold text-[var(--foreground)] mb-2">
            投稿予約
          </h2>
          <p className="text-[var(--secondary)] text-lg">
            近日公開予定です
          </p>
        </motion.div>
      </main>
      <BottomNav />
    </div>
  );
}
