"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { IntelligenceModal } from "@/components/intelligence/intelligence-modal";

type IntelligenceContextValue = {
  open: boolean;
  openIntelligence: (seed?: string) => void;
  closeIntelligence: () => void;
};

const IntelligenceContext = createContext<IntelligenceContextValue | null>(null);

export function IntelligenceProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const openIntelligence = useCallback(() => setOpen(true), []);
  const closeIntelligence = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo(
    () => ({ open, openIntelligence, closeIntelligence }),
    [open, openIntelligence, closeIntelligence]
  );

  return (
    <IntelligenceContext.Provider value={value}>
      {children}
      <IntelligenceModal open={open} onClose={closeIntelligence} />
    </IntelligenceContext.Provider>
  );
}

export function useIntelligence() {
  const ctx = useContext(IntelligenceContext);
  if (!ctx) throw new Error("useIntelligence must be used within IntelligenceProvider");
  return ctx;
}
