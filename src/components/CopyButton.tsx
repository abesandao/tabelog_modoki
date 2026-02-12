"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface CopyButtonProps {
  text: string;
  label?: string;
}

const CONFETTI_PIECES = [
  { x: 0, delay: 0, color: "var(--primary)" },
  { x: 30, delay: 0.05, color: "var(--secondary)" },
  { x: -25, delay: 0.1, color: "var(--accent)" },
  { x: 15, delay: 0.02, color: "#FFD700" },
  { x: -35, delay: 0.08, color: "var(--primary)" },
  { x: 45, delay: 0.03, color: "var(--secondary)" },
  { x: -15, delay: 0.06, color: "var(--accent)" },
  { x: 50, delay: 0.04, color: "#FF6B6B" },
];

export default function CopyButton({ text, label = "コピー" }: CopyButtonProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1200);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1200);
    }
  };

  return (
    <div className="relative">
      <motion.button
        type="button"
        onClick={handleCopy}
        className="px-4 py-3 bg-[var(--primary)] text-white font-semibold rounded-xl text-base min-h-[48px] touch-manipulation"
        whileTap={{ scale: 0.96 }}
        whileHover={{ scale: 1.02 }}
      >
        {label}
      </motion.button>

      <AnimatePresence>
        {showConfetti && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 pointer-events-none z-[100] flex items-center justify-center"
          >
            {/* 紙吹雪 */}
            {CONFETTI_PIECES.map((piece, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 rounded-sm"
                style={{
                  backgroundColor: piece.color,
                  left: `calc(50% + ${piece.x}px)`,
                  top: "40%",
                }}
                initial={{
                  y: 0,
                  rotate: 0,
                  opacity: 1,
                  scale: 1,
                }}
                animate={{
                  y: 150,
                  rotate: 360,
                  opacity: 0,
                  scale: 0.5,
                }}
                transition={{
                  duration: 1,
                  delay: piece.delay,
                  ease: "easeOut",
                }}
              />
            ))}
            {/* コピーしました！ */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="absolute top-1/2 -translate-y-1/2 bg-white text-[var(--foreground)] px-6 py-4 rounded-2xl shadow-xl font-bold text-lg border-2 border-[var(--primary)]"
            >
              コピーしました！
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
