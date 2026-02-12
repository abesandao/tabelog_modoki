"use client";

import { useCallback, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface PhotoUploadAreaProps {
  onUpload: (file: File) => void | Promise<void>;
  /** 写真選択後にその場でアップロードせず、onFileSelect で親に渡す（デフォルト: false） */
  deferUpload?: boolean;
  onFileSelect?: (file: File) => void;
  /** 選択済みの写真（deferUpload 時はプレビュー表示用） */
  selectedFile?: File | null;
}

export default function PhotoUploadArea({ onUpload, deferUpload, onFileSelect, selectedFile }: PhotoUploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        if (deferUpload && onFileSelect) {
          onFileSelect(file);
        } else {
          setIsProcessing(true);
          try {
            await onUpload(file);
          } finally {
            setIsProcessing(false);
          }
        }
      }
    },
    [deferUpload, onFileSelect, onUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        if (deferUpload && onFileSelect) {
          onFileSelect(file);
        } else {
          setIsProcessing(true);
          try {
            await onUpload(file);
          } finally {
            setIsProcessing(false);
          }
        }
      }
      e.target.value = "";
    },
    [deferUpload, onFileSelect, onUpload]
  );

  const hasPreview = deferUpload && selectedFile;

  return (
    <div className="px-4 py-6">
      <motion.label
        htmlFor="photo-upload"
        className={`
          flex flex-col items-center justify-center
          min-h-[180px] w-full
          rounded-2xl border-2 border-dashed
          cursor-pointer transition-colors
          touch-manipulation
          ${isDragging ? "border-[var(--primary)] bg-[var(--primary)]/10 scale-[1.02]" : "border-[var(--border)] bg-white"}
          ${isProcessing ? "pointer-events-none" : ""}
        `}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        animate={isDragging ? { scale: 1.02 } : { scale: 1 }}
        transition={{ duration: 0.2 }}
        whileTap={!isProcessing ? { scale: 0.98 } : {}}
      >
        <input
          id="photo-upload"
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileSelect}
          className="sr-only"
          aria-label="写真を選択"
          disabled={isProcessing}
        />
        <AnimatePresence mode="wait">
          {isProcessing ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="w-16 h-16 rounded-full bg-[var(--primary)]/20 flex items-center justify-center"
              >
                <span className="text-3xl">✨</span>
              </motion.div>
              <p className="text-[var(--foreground)] text-lg font-medium">
                AIが写真を分析しています…
              </p>
              <p className="text-[var(--secondary)] text-base">
                少々お待ちください
              </p>
            </motion.div>
          ) : hasPreview ? (
            <motion.div
              key="preview"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-3"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-[var(--primary)]/30">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="選択した写真"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <p className="text-[var(--foreground)] font-medium text-sm">
                写真を選択しました
              </p>
              <p className="text-[var(--secondary)] text-xs">
                下の住所・店名を入力してから生成開始
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="upload"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <div
                className="w-16 h-16 rounded-full bg-[var(--primary)]/20 flex items-center justify-center"
                aria-hidden
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="36"
                  height="36"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-[var(--primary)]"
                >
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
                  <circle cx="9" cy="9" r="2" />
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
                </svg>
              </div>
              <div className="text-center">
                <p className="text-[var(--foreground)] text-lg font-semibold">
                  写真をここにドロップ
                </p>
                <p className="text-[var(--secondary)] text-base mt-1">
                  またはタップして選択
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.label>
    </div>
  );
}
