"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";

export interface StoreInput {
  prefecture: string;
  city: string;
  storeName: string;
}

interface StoreInputContextType {
  storeInput: StoreInput;
  setStoreInput: (input: Partial<StoreInput>) => void;
  clearStoreInput: () => void;
}

const defaultInput: StoreInput = {
  prefecture: "",
  city: "",
  storeName: "",
};

const StoreInputContext = createContext<StoreInputContextType | undefined>(undefined);

export function StoreInputProvider({ children }: { children: ReactNode }) {
  const [storeInput, setState] = useState<StoreInput>(defaultInput);

  const setStoreInput = useCallback((input: Partial<StoreInput>) => {
    setState((prev) => ({ ...prev, ...input }));
  }, []);

  const clearStoreInput = useCallback(() => {
    setState(defaultInput);
  }, []);

  return (
    <StoreInputContext.Provider value={{ storeInput, setStoreInput, clearStoreInput }}>
      {children}
    </StoreInputContext.Provider>
  );
}

export function useStoreInput() {
  const context = useContext(StoreInputContext);
  if (context === undefined) {
    throw new Error("useStoreInput must be used within a StoreInputProvider");
  }
  return context;
}
