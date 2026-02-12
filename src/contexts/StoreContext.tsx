"use client";

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";

export interface StoreInfo {
  name: string;
  address: string;
  businessHours: string;
  latestReview: string;
}

interface StoreContextType {
  storeInfo: StoreInfo | null;
  linkStore: (shopName: string) => void;
  linkStoreFromApi: (apiData: { name: string; address: string; business_hours_today: string; latest_review: string }) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);
const STORAGE_KEY = "local-sns-store-info";

const MOCK_STORES: Record<string, StoreInfo> = {
  まりえもんカフェ: {
    name: "まりえもんカフェ",
    address: "〒123-4567 東京都渋谷区〇〇 1-2-3",
    businessHours: "10:00〜20:00（今日は20時まで）",
    latestReview: "コーヒーが香ばしくて最高！また来ます",
  },
  サンプル食堂: {
    name: "サンプル食堂",
    address: "〒100-0001 東京都千代田区×× 4-5-6",
    businessHours: "11:00〜22:00（今日は22時まで）",
    latestReview: "量が多くて満足。親切な接客でした",
  },
  デフォルト: {
    name: "お店",
    address: "〒000-0000 住所が取得されます",
    businessHours: "10:00〜19:00（今日は19時まで）",
    latestReview: "素敵なお店ですというお声をいただきました",
  },
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setStoreInfo(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const linkStore = useCallback((shopName: string) => {
    const trimmed = shopName.trim();
    const info = MOCK_STORES[trimmed] ?? {
      ...MOCK_STORES.デフォルト,
      name: trimmed || "お店",
    };
    setStoreInfo(info);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
  }, []);

  const linkStoreFromApi = useCallback((apiData: { name: string; address: string; business_hours_today: string; latest_review: string }) => {
    const info: StoreInfo = {
      name: apiData.name || "お店",
      address: apiData.address || "",
      businessHours: apiData.business_hours_today || "",
      latestReview: apiData.latest_review || "",
    };
    setStoreInfo(info);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(info));
    } catch {
      // ignore
    }
  }, []);

  return (
    <StoreContext.Provider value={{ storeInfo, linkStore, linkStoreFromApi }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
