"use client";

import React from "react";
import { AuditStoreProvider } from "@/lib/audit-store";
import { ScribbleTransitionProvider } from "@/components/scribble-transition";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuditStoreProvider>
      <ScribbleTransitionProvider>{children}</ScribbleTransitionProvider>
    </AuditStoreProvider>
  );
}
