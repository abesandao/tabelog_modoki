"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useStore } from "@/contexts/StoreContext";
import { searchStore } from "@/lib/api";

export default function SettingsPage() {
  const { storeInfo, linkStore, linkStoreFromApi } = useStore();
  const [shopName, setShopName] = useState("");
  const [showNotification, setShowNotification] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const apiData = await searchStore(shopName.trim());
      if (apiData) {
        linkStoreFromApi(apiData);
      } else {
        linkStore(shopName);
      }
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch {
      setError("取得に失敗しました。シミュレーションで表示します。");
      linkStore(shopName);
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      <Header />
      <main className="flex-1 px-4 py-6">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-8"
        >
          {/* 店舗情報取得 */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-[var(--foreground)]">
              店舗情報の取得
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="shop-name"
                  className="block text-sm font-medium text-[var(--foreground)] mb-2"
                >
                  お店の名前を入力
                </label>
                <input
                  id="shop-name"
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="例：まりえもんカフェ"
                  className="w-full px-4 py-4 text-lg rounded-xl border-2 border-[var(--border)] bg-white focus:border-[var(--primary)] focus:outline-none touch-manipulation"
                  autoComplete="off"
                />
              </div>
              {error && (
                <p className="text-sm text-amber-600">{error}</p>
              )}
              <motion.button
                type="submit"
                disabled={!shopName.trim() || isLoading}
                className="w-full py-4 bg-[var(--primary)] text-white font-semibold rounded-xl text-lg min-h-[48px] touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed"
                whileTap={{ scale: 0.98 }}
                whileHover={{ scale: 1.01 }}
              >
                {isLoading ? "取得中…" : "お店と連携する"}
              </motion.button>
            </form>
          </section>

          {/* 通知 */}
          <AnimatePresence>
            {showNotification && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="bg-[var(--accent)]/20 border border-[var(--accent)] rounded-xl p-4"
              >
                <p className="text-[var(--foreground)] font-bold text-lg flex items-center gap-2">
                  <span>✅</span> 店舗情報を取得しました！
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 取得した店舗情報 */}
          <AnimatePresence>
            {storeInfo && (
              <motion.section
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                <h2 className="text-lg font-bold text-[var(--foreground)]">
                  取得した店舗情報
                </h2>
                <div className="bg-white rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
                  <div className="p-4 space-y-4">
                    <div>
                      <p className="text-xs text-[var(--secondary)] mb-1">
                        店名
                      </p>
                      <p className="text-lg font-semibold text-[var(--foreground)]">
                        {storeInfo.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--secondary)] mb-1">
                        住所
                      </p>
                      <p className="text-base text-[var(--foreground)]">
                        {storeInfo.address}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--secondary)] mb-1">
                        営業時間
                      </p>
                      <p className="text-base text-[var(--foreground)]">
                        {storeInfo.businessHours}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--secondary)] mb-1">
                        最新のクチコミ
                      </p>
                      <p className="text-base text-[var(--foreground)] italic">
                        「{storeInfo.latestReview}」
                      </p>
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {!storeInfo && !showNotification && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[var(--secondary)] text-base"
            >
              上記で店名を入力して連携すると、SNS投稿文に自動で営業時間やクチコミが組み込まれます
            </motion.p>
          )}
        </motion.div>
      </main>
      <BottomNav />
    </div>
  );
}
