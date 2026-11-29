import { Link } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import { money } from "@/lib/desk/model";
import { cn } from "@/lib/utils";

export function Page({
  title,
  lede,
  children,
  narrow,
}: {
  title: string;
  lede?: string;
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <div className={cn("space-y-5", narrow && "mx-auto max-w-xl")}>
      <header>
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
        {lede ? <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lede}</p> : null}
      </header>
      {children}
    </div>
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-5 md:p-6", className)}>{children}</section>
  );
}

export function Button({
  className,
  tone = "primary",
  type = "button",
  ...props
}: ComponentProps<"button"> & { tone?: "primary" | "quiet" | "danger" | "ghost" }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40",
        tone === "primary" && "bg-ink text-surface hover:bg-ink/90",
        tone === "quiet" && "border border-line bg-surface text-ink hover:bg-paper",
        tone === "danger" && "bg-danger text-surface hover:bg-danger/90",
        tone === "ghost" && "h-10 text-muted hover:bg-paper hover:text-ink",
        className,
      )}
      {...props}
    />
  );
}

export function TextLink({
  to,
  children,
  className,
  tone = "primary",
}: {
  to: "/home" | "/income" | "/referral" | "/auto-trade" | "/account" | "/deposit" | "/withdrawal" | "/transactions" | "/activate";
  children: ReactNode;
  className?: string;
  tone?: "primary" | "quiet";
}) {
  return (
    <Link
      to={to}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium",
        tone === "primary" && "bg-ink text-surface",
        tone === "quiet" && "border border-line bg-surface text-ink",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Pill({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad" | "accent";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "neutral" && "bg-paper text-muted",
        tone === "good" && "bg-success/10 text-success",
        tone === "warn" && "bg-warning/10 text-warning",
        tone === "bad" && "bg-danger/10 text-danger",
        tone === "accent" && "bg-accent/10 text-accent",
      )}
    >
      {children}
    </span>
  );
}

export function Field({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block space-y-2 text-sm font-medium">
      <span>{label}</span>
      <input
        className="h-12 w-full rounded-xl border border-line bg-surface px-3 font-mono text-base text-ink outline-none focus:border-accent"
        {...props}
      />
    </label>
  );
}

export function Money({ cents, className }: { cents: number; className?: string }) {
  return <span className={cn("font-display tracking-tight tabular-nums", className)}>{money(cents)}</span>;
}
