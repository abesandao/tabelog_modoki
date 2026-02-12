"use client";

import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import type { JobResult } from "@/lib/api";

interface JobContextType {
  jobId: string | null;
  apiResult: JobResult | null;
  setJob: (jobId: string) => void;
  setApiResult: (result: JobResult) => void;
  clearJob: () => void;
}

const JobContext = createContext<JobContextType | undefined>(undefined);

export function JobProvider({ children }: { children: ReactNode }) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [apiResult, setApiResult] = useState<JobResult | null>(null);

  const setJob = useCallback((id: string) => {
    setJobId(id);
  }, []);

  const setResult = useCallback((result: JobResult) => {
    setApiResult(result);
  }, []);

  const clearJob = useCallback(() => {
    setJobId(null);
    setApiResult(null);
  }, []);

  return (
    <JobContext.Provider
      value={{
        jobId,
        apiResult,
        setJob,
        setApiResult: setResult,
        clearJob,
      }}
    >
      {children}
    </JobContext.Provider>
  );
}

export function useJob() {
  const context = useContext(JobContext);
  if (context === undefined) {
    throw new Error("useJob must be used within a JobProvider");
  }
  return context;
}
