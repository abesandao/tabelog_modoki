"use client";

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import type { JobResult } from "@/lib/api";

export interface RecentPostItem {
  job_id: string;
  store_name: string;
  date: string;
  instagram_url?: string;
  result: JobResult;
}

const STORAGE_KEY = "local-sns-recent-posts";
const MAX_ITEMS = 20;

interface RecentPostsContextType {
  recentPosts: RecentPostItem[];
  addRecentPost: (item: Omit<RecentPostItem, "date">) => void;
  viewingPost: RecentPostItem | null;
  setViewingPost: (item: RecentPostItem | null) => void;
}

const RecentPostsContext = createContext<RecentPostsContextType | undefined>(undefined);

function loadFromStorage(): RecentPostItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentPostItem[];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

function saveToStorage(items: RecentPostItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // ignore
  }
}

export function RecentPostsProvider({ children }: { children: ReactNode }) {
  const [recentPosts, setRecentPosts] = useState<RecentPostItem[]>([]);
  const [viewingPost, setViewingPost] = useState<RecentPostItem | null>(null);

  useEffect(() => {
    setRecentPosts(loadFromStorage());
  }, []);

  const addRecentPost = useCallback((item: Omit<RecentPostItem, "date">) => {
    const newItem: RecentPostItem = {
      ...item,
      date: new Date().toLocaleDateString("ja-JP", { month: "numeric", day: "numeric" }),
    };
    setRecentPosts((prev) => {
      const filtered = prev.filter((p) => p.job_id !== item.job_id);
      const next = [newItem, ...filtered].slice(0, MAX_ITEMS);
      saveToStorage(next);
      return next;
    });
  }, []);

  return (
    <RecentPostsContext.Provider value={{ recentPosts, addRecentPost, viewingPost, setViewingPost }}>
      {children}
    </RecentPostsContext.Provider>
  );
}

export function useRecentPosts() {
  const context = useContext(RecentPostsContext);
  if (context === undefined) {
    throw new Error("useRecentPosts must be used within a RecentPostsProvider");
  }
  return context;
}
