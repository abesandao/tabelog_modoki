"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const navItems = [
  { href: "/", icon: "🏠", label: "ホーム" },
  { href: "/schedule", icon: "📅", label: "予約" },
  { href: "/settings", icon: "⚙️", label: "設定" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-t border-[var(--border)]"
      aria-label="メインナビゲーション"
    >
      <div className="flex justify-around items-center h-16 px-4 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex flex-col items-center justify-center
                min-w-[64px] min-h-[48px] rounded-xl
                transition-colors touch-manipulation
                ${isActive ? "text-[var(--primary)]" : "text-[var(--secondary)]"}
              `}
              aria-current={isActive ? "page" : undefined}
              aria-label={item.label}
            >
              <span className="text-2xl mb-0.5" aria-hidden>
                {item.icon}
              </span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
