"use client";

import { useMemo } from "react";
import { PREFECTURES, PREFECTURE_CITIES } from "@/data/prefectures";
import { useStoreInput } from "@/contexts/StoreInputContext";

export default function StoreInputForm() {
  const { storeInput, setStoreInput } = useStoreInput();

  const cities = useMemo(() => {
    if (!storeInput.prefecture) return [] as readonly string[];
    return PREFECTURE_CITIES[storeInput.prefecture] ?? [];
  }, [storeInput.prefecture]);

  return (
    <div className="px-4 pb-6 space-y-4">
      <h2 className="text-base font-semibold text-[var(--foreground)]">
        お店の場所と名前
      </h2>

      <div>
        <label htmlFor="prefecture" className="block text-sm font-medium text-[var(--foreground)] mb-1">
          都道府県
        </label>
        <select
          id="prefecture"
          value={storeInput.prefecture}
          onChange={(e) => {
            setStoreInput({ prefecture: e.target.value, city: "" });
          }}
          className="w-full px-4 py-3 rounded-xl border-2 border-[var(--border)] bg-white text-[var(--foreground)] text-base focus:border-[var(--primary)] focus:outline-none"
        >
          <option value="">選択してください</option>
          {PREFECTURES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="city" className="block text-sm font-medium text-[var(--foreground)] mb-1">
          市区町村
        </label>
        <select
          id="city"
          value={storeInput.city}
          onChange={(e) => setStoreInput({ city: e.target.value })}
          disabled={!storeInput.prefecture}
          className="w-full px-4 py-3 rounded-xl border-2 border-[var(--border)] bg-white text-[var(--foreground)] text-base focus:border-[var(--primary)] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <option value="">選択してください</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="storeName" className="block text-sm font-medium text-[var(--foreground)] mb-1">
          店の名前 <span className="text-red-500">*</span>
        </label>
        <input
          id="storeName"
          type="text"
          value={storeInput.storeName}
          onChange={(e) => setStoreInput({ storeName: e.target.value })}
          placeholder="例：まりえもんカフェ"
          className="w-full px-4 py-3 rounded-xl border-2 border-[var(--border)] bg-white text-[var(--foreground)] text-base placeholder:text-[var(--secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
        />
      </div>
    </div>
  );
}
