import { cn } from "@/lib/utils";

export function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function Pill({ children, tone = "slate" }: { children: React.ReactNode; tone?: "green" | "amber" | "red" | "slate" | "brand" }) {
  const tones = {
    green: "bg-success/10 text-success",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-danger/10 text-danger",
    slate: "bg-paper text-slate",
    brand: "bg-brand-soft text-brand",
  };
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <article className="rounded-2xl border border-line bg-surface p-3.5 sm:rounded-3xl sm:p-4">
      <p className="text-xs text-slate sm:text-sm">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</p>
      {note ? <p className="mt-1 text-xs text-slate tabular-nums">{note}</p> : null}
    </article>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const inputClass = "h-11 w-full rounded-xl border border-line bg-surface px-3 text-base outline-none focus:border-brand sm:text-sm";
