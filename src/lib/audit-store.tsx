"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import {
  type BillDraft,
  type QuoteDraft,
  createEmptyFields,
  createEmptyMonthlyUnits,
} from "@/lib/audit-draft";
import {
  DEFAULT_REALITY_ANSWERS,
  buildSampleCaseAQuote,
  buildSampleCaseBQuote,
  buildRealTouBill,
  buildSampleCaseCBill,
  buildSampleLahoreBill,
} from "@/lib/sample-presets";
import type { RealityAnswers } from "@/core/types";

export type AppMode = "solar_audit" | "cliff_shield";

interface AuditStoreValue {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  quotes: QuoteDraft[];
  addOrReplaceQuote: (quote: QuoteDraft) => void;
  updateQuote: (id: string, updater: (prev: QuoteDraft) => QuoteDraft) => void;
  removeQuote: (id: string) => void;
  bill: BillDraft | null;
  setBill: (bill: BillDraft | null) => void;
  updateBill: (updater: (prev: BillDraft) => BillDraft) => void;
  realityAnswers: RealityAnswers;
  setRealityAnswers: (updater: Partial<RealityAnswers>) => void;
  loadInstantQuotesComparison: () => void;
  loadInstantCaseCBill: () => void;
  loadInstantTouBill: () => void;
  resetSession: () => void;
}

const AuditStoreContext = createContext<AuditStoreValue | null>(null);

export function createManualQuoteDraft(label = "Quote 1"): QuoteDraft {
  return {
    id: `quote-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    sourceName: "Manual entry",
    previewUrls: [],
    extractionMode: "manual",
    confirmed: false,
    fields: createEmptyFields(),
  };
}

export function createManualBillDraft(): BillDraft {
  return {
    sourceName: "12-number entry",
    previewUrls: [],
    entryMethod: "manual",
    extractionMode: "manual",
    confirmed: false,
    fields: createEmptyFields(),
    monthlyUnits: createEmptyMonthlyUnits(12),
  };
}

export function AuditStoreProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppMode>("solar_audit");
  const [quotes, setQuotes] = useState<QuoteDraft[]>([]);
  const [bill, setBill] = useState<BillDraft | null>(null);
  const [realityAnswers, setRealityAnswersState] = useState<RealityAnswers>(
    DEFAULT_REALITY_ANSWERS,
  );

  const addOrReplaceQuote = useCallback((quote: QuoteDraft) => {
    setQuotes((prev) => {
      const idx = prev.findIndex((q) => q.id === quote.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = quote;
        return copy;
      }
      if (prev.length >= 3) return prev;
      return [...prev, quote];
    });
  }, []);

  const updateQuote = useCallback(
    (id: string, updater: (prev: QuoteDraft) => QuoteDraft) => {
      setQuotes((prev) => prev.map((q) => (q.id === id ? updater(q) : q)));
    },
    [],
  );

  const removeQuote = useCallback((id: string) => {
    setQuotes((prev) => prev.filter((q) => q.id !== id));
  }, []);

  const updateBill = useCallback((updater: (prev: BillDraft) => BillDraft) => {
    setBill((prev) => (prev ? updater(prev) : updater(createManualBillDraft())));
  }, []);

  const setRealityAnswers = useCallback((updater: Partial<RealityAnswers>) => {
    setRealityAnswersState((prev) => ({ ...prev, ...updater }));
  }, []);

  const loadInstantQuotesComparison = useCallback(() => {
    setMode("solar_audit");
    setQuotes([buildSampleCaseAQuote(), buildSampleCaseBQuote()]);
    setBill(buildSampleLahoreBill());
    setRealityAnswersState(DEFAULT_REALITY_ANSWERS);
  }, []);

  const loadInstantCaseCBill = useCallback(() => {
    setMode("cliff_shield");
    setBill(buildSampleCaseCBill());
    setRealityAnswersState({
      occupancy: "mixed",
      dailyOutageHours: 1,
      meterType: "protected",
      cityId: "lahore",
    });
  }, []);

  const loadInstantTouBill = useCallback(() => {
    setMode("cliff_shield");
    setBill(buildRealTouBill());
    setRealityAnswersState({
      occupancy: "mixed",
      dailyOutageHours: 1,
      meterType: "three_tou",
      cityId: "karachi",
    });
  }, []);

  const resetSession = useCallback(() => {
    setQuotes([]);
    setBill(null);
    setRealityAnswersState(DEFAULT_REALITY_ANSWERS);
  }, []);

  return (
    <AuditStoreContext.Provider
      value={{
        mode,
        setMode,
        quotes,
        addOrReplaceQuote,
        updateQuote,
        removeQuote,
        bill,
        setBill,
        updateBill,
        realityAnswers,
        setRealityAnswers,
        loadInstantQuotesComparison,
        loadInstantCaseCBill,
        loadInstantTouBill,
        resetSession,
      }}
    >
      {children}
    </AuditStoreContext.Provider>
  );
}

export function useAuditStore() {
  const ctx = useContext(AuditStoreContext);
  if (!ctx) {
    throw new Error("useAuditStore must be used inside AuditStoreProvider");
  }
  return ctx;
}
