"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <Button type="button" size="sm" onClick={() => void copy()}>
      {copied ? <Check className="ink-icon h-4 w-4" strokeWidth={2.2} /> : <Copy className="h-4 w-4" strokeWidth={1.8} />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}
