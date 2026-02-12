"use client";

import { ReactNode } from "react";
import { StoreProvider } from "@/contexts/StoreContext";
import { StoreInputProvider } from "@/contexts/StoreInputContext";
import { UploadProvider } from "@/contexts/UploadContext";
import { JobProvider } from "@/contexts/JobContext";
import { RecentPostsProvider } from "@/contexts/RecentPostsContext";

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <StoreInputProvider>
        <UploadProvider>
          <JobProvider>
            <RecentPostsProvider>
              {children}
            </RecentPostsProvider>
          </JobProvider>
        </UploadProvider>
      </StoreInputProvider>
    </StoreProvider>
  );
}
