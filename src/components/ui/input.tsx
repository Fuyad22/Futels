import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full rounded-lg border border-black/15 px-3.5 py-2.5 text-[14.5px] text-ink outline-none transition-colors duration-150 placeholder:text-black/35 hover:border-black/25 focus-visible:border-brass focus-visible:ring-2 focus-visible:ring-brass/40",
        className
      )}
      {...props}
    />
  );
}
