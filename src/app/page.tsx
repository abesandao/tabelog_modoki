"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Header from "@/components/Header";
import PhotoUploadArea from "@/components/PhotoUploadArea";
import StoreInputForm from "@/components/StoreInputForm";
import RecentPosts from "@/components/RecentPosts";
import BottomNav from "@/components/BottomNav";
import { useUpload } from "@/contexts/UploadContext";
import { useJob } from "@/contexts/JobContext";
import { useStoreInput } from "@/contexts/StoreInputContext";
import { uploadImage } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const { setUploadedImage } = useUpload();
  const { setJob } = useJob();
  const { storeInput } = useStoreInput();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const handleUpload = useCallback(
    async (file: File) => {
      setUploadError(null);
      setIsStarting(true);
      try {
        const { job_id } = await uploadImage(file);
        setUploadedImage(file);
        setJob(job_id);
        router.push("/analyze");
      } catch (e) {
        const msg = e instanceof Error ? e.message : "";
        setUploadError(
          msg.includes("Failed to fetch") || msg.includes("NetworkError")
            ? "バックエンドに接続できません。バックエンドが起動しているか確認してください。（uvicorn main:app --reload --port 8001）"
            : "アップロードに失敗しました。もう一度お試しください。"
        );
      } finally {
        setIsStarting(false);
      }
    },
    [router, setUploadedImage, setJob]
  );

  const canStart = selectedFile && storeInput.storeName.trim().length > 0;
  const isProcessing = isStarting;

  const handleStart = useCallback(() => {
    if (!selectedFile || !canStart || isProcessing) return;
    handleUpload(selectedFile);
  }, [selectedFile, canStart, isProcessing, handleUpload]);

  return (
    <div className="min-h-screen pb-20 flex flex-col">
      <Header />
      <main className="flex-1">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {uploadError && (
            <div className="mx-4 mt-4 p-4 bg-red-100 text-red-700 rounded-xl">
              {uploadError}
            </div>
          )}
          <PhotoUploadArea
            onUpload={handleUpload}
            deferUpload
            onFileSelect={setSelectedFile}
            selectedFile={selectedFile}
          />
          <StoreInputForm />
          {selectedFile && (
            <div className="px-4 pb-4">
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleStart}
                disabled={!canStart || isProcessing}
                className="w-full py-4 rounded-xl bg-[var(--primary)] text-white font-semibold text-lg min-h-[48px] touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessing ? "生成を開始しています…" : "生成開始"}
              </motion.button>
              {!storeInput.storeName.trim() && (
                <p className="mt-2 text-sm text-[var(--secondary)] text-center">
                  店の名前を入力してください
                </p>
              )}
            </div>
          )}
          <RecentPosts />
        </motion.div>
      </main>
      <BottomNav />
    </div>
  );
}
