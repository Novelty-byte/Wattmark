"use client";

import React from "react";
import { AuditStoreProvider } from "@/lib/audit-store";
import { ScribbleTransitionProvider } from "@/components/scribble-transition";
import { AppShell } from "@/components/app-shell";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuditStoreProvider>
      <ScribbleTransitionProvider>
        <AppShell>{children}</AppShell>
      </ScribbleTransitionProvider>
    </AuditStoreProvider>
  );
}
