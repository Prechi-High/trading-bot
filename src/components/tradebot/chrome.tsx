import { Link } from "@tanstack/react-router";
import { Bot, Eye, EyeOff, Headphones, Lock, Mail, Shield, User, Users, Zap } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-ink", className)}>
      <span className="flex h-5 items-end gap-0.5" aria-hidden="true">
        <span className="h-2 w-1 rounded-sm bg-brand" />
        <span className="h-3 w-1 rounded-sm bg-brand" />
        <span className="h-4 w-1 rounded-sm bg-brand" />
        <span className="h-5 w-1 rounded-sm bg-brand" />
      </span>
      TradeBot
    </Link>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1.5 text-sm font-medium text-brand">
      {children}
    </span>
  );
}

export function Field({
  label,
  icon,
  type = "text",
  secret,
  ...props
}: ComponentProps<"input"> & { label: string; icon?: "mail" | "lock" | "user" | "users"; secret?: boolean }) {
  const [shown, setShown] = useState(false);
  const Icon = icon === "lock" ? Lock : icon === "user" ? User : icon === "users" ? Users : Mail;
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-brand">
        {icon ? <Icon className="size-4 shrink-0 text-slate" /> : null}
        <input
          {...props}
          type={secret ? (shown ? "text" : "password") : type}
          className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate sm:text-sm"
        />
        {secret ? (
          <button
            type="button"
            className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-slate hover:text-ink"
            onClick={() => setShown((value) => !value)}
            aria-label="Toggle password"
          >
            {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        ) : null}
      </span>
    </label>
  );
}

export function BrandButton({ children, className, ...props }: ComponentProps<"button">) {
  return (
    <button
      className={cn(
        "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold whitespace-nowrap text-surface transition-colors hover:bg-brand-deep disabled:opacity-40",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function HeroArt() {
  return (
    <div className="relative mx-auto mt-8 h-72 w-full max-w-md">
      <div className="absolute top-8 right-4 h-48 w-56 rounded-3xl bg-brand/15" />
      <div className="absolute bottom-6 left-2 h-40 w-48 rounded-3xl bg-brand/10" />
      <div className="absolute top-10 left-8 w-64 rounded-3xl border border-line bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span className="flex items-center gap-2">
            <span className="text-brand">|||</span> AI Trading
          </span>
          <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs text-success">Active</span>
        </div>
        <svg viewBox="0 0 220 80" className="mt-4 h-16 w-full text-brand" aria-hidden="true">
          <path d="M4 58 C 30 58, 40 30, 70 34 S 110 62, 140 40 190 18, 216 16" fill="none" stroke="currentColor" strokeWidth="3" />
        </svg>
      </div>
      <div className="absolute top-0 right-0 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2 text-sm font-medium shadow-sm">
        <Bot className="size-4 text-brand" /> Bot
      </div>
      <div className="absolute bottom-4 left-0 rounded-2xl border border-line bg-surface px-3 py-2 text-sm shadow-sm">
        <span className="font-medium">Auto Trade</span>
      </div>
      <div className="absolute right-6 bottom-2 rounded-2xl border border-line bg-surface px-3 py-2 shadow-sm">
        <p className="text-xs text-slate">Daily Income</p>
        <p className="font-semibold text-success tabular-nums">+2.48%</p>
      </div>
    </div>
  );
}

export function FeatureRow({
  items,
}: {
  items: { icon: "shield" | "zap" | "bars" | "headphones"; title: string; text: string }[];
}) {
  const icons = { shield: Shield, zap: Zap, bars: Bot, headphones: Headphones };
  return (
    <div className="mt-10 grid gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const Icon = icons[item.icon];
        return (
          <div key={item.title} className="flex gap-3">
            <Icon className="mt-0.5 size-5 shrink-0 text-brand" />
            <div>
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="text-xs leading-relaxed text-slate">{item.text}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Split({
  children,
  aside,
}: {
  children: ReactNode;
  aside: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-brand-mist text-ink">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center gap-6 px-4 py-6 sm:px-5 sm:py-8 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10">
        <div className="flex items-center justify-between lg:hidden">
          <Mark />
          <Link to="/support" className="text-xs font-semibold text-brand">
            Need help?
          </Link>
        </div>
        <section className="hidden lg:order-1 lg:block">
          <Mark />
          {aside}
        </section>
        <section className="w-full rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 md:p-8 lg:order-2">
          {children}
        </section>
      </div>
    </main>
  );
}
