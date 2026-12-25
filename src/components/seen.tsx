"use client";

import React from "react";
import { replayInk, watchSeen } from "@/lib/watch-seen";

/** Lets server-rendered lists hold their ink animations until they are scrolled to. */
export function Seen({
  as: Tag = "div",
  replay = false,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: "div" | "li" | "ul" | "tbody";
  /** Draw it again when the pointer comes back. */
  replay?: boolean;
}) {
  return (
    <Tag
      ref={watchSeen}
      onPointerEnter={replay ? (e) => replayInk(e.currentTarget) : undefined}
      {...props}
    />
  );
}
