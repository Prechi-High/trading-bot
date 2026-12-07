import { Link } from "@tanstack/react-router";
import { Bot, Eye, EyeOff, Headphones, Lock, Mail, Shield, User, Users, Zap } from "lucide-react";
import { useState, type ComponentProps, type ReactNode } from "react";
import { AiSignalEqualizer } from "@/components/desk/ai-visuals";
import { cn } from "@/lib/utils";

export function Mark({
  className,
  variant = "horizontal",
}: {
  className?: string;
  variant?: "horizontal" | "stacked";
}) {
  const src =
    variant === "stacked"
      ? "/ally-invest/ally-invest-logo-new-upload.webp"
      : "/ally-invest/ally-invest-logo-new-upload.webp";
  return (
    <Link to="/" className={cn("group inline-flex shrink-0 items-center", className)}>
      <img
        src={src}
        alt="Ally Invest"
        onError={(event) => { event.currentTarget.src = "/assets/aistudio/Ally_Invest_Gradient_Logo_31e36206.png"; }}
        className={cn(
          "w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]",
          variant === "stacked" ? "h-20 sm:h-24" : "h-10 sm:h-11",
        )}
      />
    </Link>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-brand uppercase">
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
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl border border-line bg-surface px-3 transition-all duration-150 focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/12">
        {icon ? <Icon className="size-4 shrink-0 text-slate transition-colors group-focus-within:text-brand" /> : null}
        <input
          {...props}
          type={secret ? (shown ? "text" : "password") : type}
          className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate sm:text-sm"
        />
        {secret ? (
          <button
            type="button"
            className="btn-tactile -mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-slate hover:bg-brand-mist hover:text-ink"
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
        "btn-tactile group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold whitespace-nowrap text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20 disabled:opacity-40",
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
    <div className="relative mx-auto mt-8 h-72 w-full max-w-md select-none">
      <div className="absolute top-8 right-4 h-48 w-56 rounded-3xl bg-brand/12 blur-[1px]" />
      <div className="absolute bottom-6 left-2 h-40 w-48 rounded-3xl bg-brand/8" />
      <div className="card-surface absolute top-10 left-8 w-68 rounded-3xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span className="flex items-center gap-2">
            <AiSignalEqualizer active tone="brand" />
            <span>AI Trading</span>
          </span>
          <span className="text-xs font-semibold text-success">Active</span>
        </div>
        <svg viewBox="0 0 220 80" className="mt-4 h-16 w-full text-brand" aria-hidden="true">
          <defs>
            <linearGradient id="hero-art-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5646f6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#5646f6" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M4 58 C 30 58, 40 30, 70 34 S 110 62, 140 40 190 18, 216 16 L 216 78 L 4 78 Z" fill="url(#hero-art-grad)" />
          <path d="M4 58 C 30 58, 40 30, 70 34 S 110 62, 140 40 190 18, 216 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="animate-chart-draw" />
          <circle cx="216" cy="16" r="4" fill="#5646f6" />
        </svg>
      </div>
      <div className="card-surface animate-float-gentle absolute top-0 right-0 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2 text-sm font-medium">
        <Bot className="size-4 text-brand" /> Auto Bot
      </div>
      <div className="card-surface absolute bottom-4 left-0 rounded-2xl border border-line bg-surface px-3.5 py-2 text-sm">
        <span className="font-medium">Smart Cycles</span>
      </div>
      <div className="card-surface absolute right-6 bottom-2 rounded-2xl border border-line bg-surface px-3.5 py-2">
        <p className="text-[11px] font-medium text-slate">Daily Yield</p>
        <p className="font-mono text-sm font-semibold text-success tabular-nums">+2.50%</p>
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
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Icon className="size-4" />
            </span>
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
          <Link to="/support" className="text-xs font-semibold text-brand hover:underline">
            Need help?
          </Link>
        </div>
        <section className="hidden lg:order-1 lg:block">
          <Mark variant="stacked" />
          {aside}
        </section>
        <section className="card-surface animate-fade-up w-full rounded-3xl border border-line bg-surface p-5 sm:p-6 md:p-8 lg:order-2">
          {children}
        </section>
      </div>
    </main>
  );
}
