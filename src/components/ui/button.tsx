import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost";

export function buttonVariants({
  variant = "primary",
  className,
}: {
  variant?: ButtonVariant;
  className?: string;
} = {}) {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-50",
    variant === "primary" && "bg-brass px-5 py-2.5 text-brass-ink hover:opacity-90",
    variant === "secondary" &&
      "border border-black/15 px-5 py-2.5 text-ink hover:bg-black/[0.03]",
    variant === "ghost" && "px-2 py-1.5 text-muted hover:text-ink",
    className
  );
}

export function Button({
  variant,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button className={buttonVariants({ variant, className })} {...props} />;
}
