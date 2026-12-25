"use client";

import React, { useMemo, useState } from "react";
import { Printer } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Crow } from "@/components/crow";
import { FlowBar, PageTitle } from "@/components/flow-bar";
import { BillReport } from "@/components/report/bill-report";
import { QuoteReport } from "@/components/report/quote-report";
import { SampleReports } from "@/components/sample-reports";
import { useScribbleRouter } from "@/components/scribble-transition";
import { useAuditStore } from "@/lib/audit-store";
import {
  auditQuote,
  billDraftToHistory,
  buildCliffShareMessage,
  compareQuotes,
  evaluateCliff,
  quoteDraftToSpec,
} from "@/core";
import { Button } from "@/components/ui/button";
import { Segmented, Sheet, SheetHeader } from "@/components/ui/sheet";

export default function ReportPage() {
  const { push } = useScribbleRouter();
  const { mode, setMode, quotes, bill, realityAnswers } = useAuditStore();
  const [selectedQuoteId, setSelectedQuoteId] = useState("");

  const billHistory = useMemo(() => (bill ? billDraftToHistory(bill) : null), [bill]);

  const audits = useMemo(
    () =>
      quotes.map((q) =>
        auditQuote(quoteDraftToSpec(q), { bill: billHistory, answers: realityAnswers }),
      ),
    [quotes, billHistory, realityAnswers],
  );
  const comparison = useMemo(() => compareQuotes(audits), [audits]);
  const cliff = useMemo(() => (billHistory ? evaluateCliff(billHistory) : null), [billHistory]);

  if (quotes.length === 0 && !bill) {
    return (
      <>
        <FlowBar current={3} />
        <div className="wrap max-w-[760px] py-10">
          <PageTitle
            title="No report yet"
            lead="Add a quote or a bill, confirm the figures, and the report appears here."
          />
          <Button type="button" onClick={() => push("/upload")} className="mt-5">
            Add a document
          </Button>
          <div className="relative mt-8">
            <Crow className="crow-ink crow-left right-8" />
            <Sheet>
              <SheetHeader title="Or open a finished sample" />
              <SampleReports />
            </Sheet>
          </div>
        </div>
      </>
    );
  }

  const showBill = Boolean(billHistory && cliff) && (mode === "cliff_shield" || quotes.length === 0);
  const audit = audits.find((a) => a.quoteId === selectedQuoteId) ?? audits[0] ?? null;
  const auditedQuote = quotes.find((q) => q.id === audit?.quoteId);

  return (
    <>
      <FlowBar current={3}>
        {quotes.length > 0 && bill ? (
          <Segmented
            label="Report"
            value={showBill ? "cliff_shield" : "solar_audit"}
            options={[
              { value: "solar_audit", label: "Quote" },
              { value: "cliff_shield", label: "Bill" },
            ]}
            onChange={(next) => {
              setMode(next);
              window.scrollTo(0, 0);
            }}
          />
        ) : null}
        <Button type="button" variant="ghost" size="sm" onClick={() => push("/confirm")}>
          {showBill ? "Edit bill" : "Edit figures"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label="Print or save as PDF"
          onClick={() => window.print()}
        >
          <Printer className="h-4 w-4" strokeWidth={1.8} />
          <span className="hidden sm:inline">Print</span>
        </Button>
        {showBill && cliff && cliff.status !== "cannot_check" ? (
          <CopyButton text={buildCliffShareMessage(cliff)} label="Copy" />
        ) : null}
      </FlowBar>

      {showBill && billHistory && cliff ? (
        <BillReport bill={billHistory} cliff={cliff} />
      ) : audit && auditedQuote ? (
        <QuoteReport
          audit={audit}
          comparison={comparison}
          claimedPaybackYears={quoteDraftToSpec(auditedQuote).claimedPaybackYears}
          onSelectQuote={setSelectedQuoteId}
        />
      ) : null}
    </>
  );
}
