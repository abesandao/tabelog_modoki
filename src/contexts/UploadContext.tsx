"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

interface UploadContextType {
  imageUrl: string | null;
  setUploadedImage: (file: File) => void;
  clearUploadedImage: () => void;
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export function UploadProvider({ children }: { children: ReactNode }) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  const setUploadedImage = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);
  }, []);

  const clearUploadedImage = useCallback(() => {
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(null);
  }, [imageUrl]);

  return (
    <UploadContext.Provider value={{ imageUrl, setUploadedImage, clearUploadedImage }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const context = useContext(UploadContext);
  if (context === undefined) {
    throw new Error("useUpload must be used within an UploadProvider");
  }
  return context;
}
