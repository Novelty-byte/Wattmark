import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[9px] text-[14px] font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[0.5px] active:translate-y-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--accent)] text-[var(--accent-foreground)] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_1px_2px_rgba(8,27,58,0.12)] hover:bg-[var(--accent-hover)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_-2px_rgba(15,82,255,0.32)]",
        ink:
          "bg-[var(--surface-ink)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(8,27,58,0.14)] hover:bg-[#0e2a59] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_12px_-2px_rgba(8,27,58,0.28)]",
        secondary:
          "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[0_1px_2px_rgba(8,27,58,0.04)] hover:bg-[var(--surface-subtle)] hover:border-[rgba(8,27,58,0.26)]",
        ghost:
          "text-[var(--foreground-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]",
        danger:
          "border border-red-200 bg-[var(--status-red-bg)] text-[var(--status-red)] hover:bg-red-100",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3 text-[13px]",
        lg: "h-11 px-5 text-[14px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}
