import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { when } from "@/components/admin/bits";
import { useAdmin, type AdminLevel } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/trading")({
  component: TradingAdmin,
});

function TradingAdmin() {
  const levels = useAdmin((s) => s.levels);
  const audit = useAdmin((s) => s.audit);
  const saveLevel = useAdmin((s) => s.saveLevel);\n  const createLevel = useAdmin((s) => s.createLevel);
  const [selected, setSelected] = useState(() => levels[0]?.id ?? 0);
  const current = levels.find((level) => level.id === selected) ?? levels[0];
  const [draft, setDraft] = useState<AdminLevel>(current);
  const [tab, setTab] = useState<"levels" | "cycle" | "expiry" | "audit">("levels");

  function pick(level: AdminLevel) {
    setSelected(level.id);
    setDraft(level);
    setTab("levels");
  }

  function save() {
    const min = draft.minCents ?? 0;
    if (draft.maxCents != null && draft.maxCents < min) {
      toast.error("Maximum must be at least the minimum.");
      return;
    }
    if (draft.rateBps < 0 || draft.rateBps > 10000) {
      toast.error("Daily rate must be between 0% and 100%.");
      return;
    }
    saveLevel(draft);
    toast.success(`${draft.name} saved to database`);
  }

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">Trading / Trading Levels / VIP</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Trading Levels / VIP</h1>
      <p className="mt-1 text-sm text-slate">Configure plan deposit ranges, daily rates, and cycle durations.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            const id = createLevel();
            const created = useAdmin.getState().levels.find((level) => level.id === id);
            if (created) pick(created);
            toast.success(`Level ${id} created`);
          }}
          className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface"
        >
          + Create Level
        </button>
        <div className="flex min-w-0 gap-2 overflow-x-auto pb-1">

        {([
          ["levels", `Levels (${levels.length})`],
          ["cycle", "Cycle Settings"],
          ["expiry", "Expiry Rules"],
          ["audit", "Audit History"],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={tab === id ? "h-11 shrink-0 whitespace-nowrap rounded-xl bg-brand px-4 text-sm font-semibold text-surface" : "h-11 shrink-0 whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-sm font-semibold"}>{label}</button>
        ))}
      </div>
        </div>
      </div>
      {tab === "audit" ? (
        <ul className="mt-4 space-y-2 text-sm">
          {audit.length === 0 ? <li className="rounded-2xl border border-line bg-surface p-4 text-slate">No audit events recorded yet.</li> : audit.slice(0, 8).map((row) => (
            <li key={row.id} className="rounded-2xl border border-line bg-surface p-3">{row.id} · {row.note} · {when(row.at)}</li>
          ))}
        </ul>
      ) : null}
      {tab === "cycle" ? <p className="mt-4 rounded-3xl border border-line bg-surface p-4 text-sm text-slate sm:p-5">Trading cycles run for the duration configured on each level and settle daily returns to the user’s withdrawable balance.</p> : null}
      {tab === "expiry" ? <p className="mt-4 rounded-3xl border border-line bg-surface p-4 text-sm text-slate sm:p-5">Expiry behavior determines what happens when a plan completes its cycle duration.</p> : null}
      {tab === "levels" ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
            {levels.map((level) => (
              <button key={level.id} type="button" onClick={() => pick(level)} className={level.id === draft.id ? "flex w-full flex-col justify-between gap-1 rounded-2xl border border-brand bg-brand-soft p-3.5 text-left sm:flex-row sm:items-center sm:p-4" : "flex w-full flex-col justify-between gap-1 rounded-2xl border border-line bg-surface p-3.5 text-left sm:flex-row sm:items-center sm:p-4"}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold sm:text-base">Level {level.id} · {level.tier}</span>
                  <span className="block truncate text-xs text-slate tabular-nums">{level.minCents == null ? "No min" : `Min $${(level.minCents / 100).toLocaleString()}`} · {level.maxCents == null ? "No max" : `Max $${(level.maxCents / 100).toLocaleString()}`}</span>
                </span>
                <span className={level.status === "Active" ? "text-xs font-semibold text-success" : "text-xs font-semibold text-slate"}>{level.status}</span>
              </button>
            ))}
          </div>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-lg font-semibold sm:text-xl">Level {draft.id} Configuration</h2>
            <p className="text-sm text-slate">{draft.tier} Tier Plan</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium">Plan Name
                <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
              </label>
              <label className="text-sm font-medium">Tier
                <input value={draft.tier} onChange={(event) => setDraft({ ...draft, tier: event.target.value as AdminLevel["tier"] })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
              </label>
              <NumberField label="Minimum Deposit ($)" value={draft.minCents} onChange={(value) => setDraft({ ...draft, minCents: value })} placeholder="Min ($)" />
              <NumberField label="Maximum Deposit ($) – Leave empty for Unlimited" value={draft.maxCents} onChange={(value) => setDraft({ ...draft, maxCents: value })} placeholder="Leave empty for Unlimited" />
              <label className="text-sm font-medium">Daily Earning Rate (%)
                <input value={(draft.rateBps / 100).toString()} onChange={(event) => setDraft({ ...draft, rateBps: Math.round(Number(event.target.value || 0) * 100) })} inputMode="decimal" className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
              </label>
              <label className="text-sm font-medium">Cycle Duration (days)
                <input value={draft.durationDays} onChange={(event) => setDraft({ ...draft, durationDays: Number(event.target.value || 0) })} inputMode="numeric" className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
              </label>
              {draft.id === 0 ? (
                <div className="sm:col-span-2 rounded-2xl border border-brand/30 bg-brand-soft/50 p-3.5">
                  <p className="text-xs font-semibold text-brand uppercase tracking-wider">Level 0 Welcome Bonus Settings</p>
                  <p className="mt-0.5 text-xs text-slate">Set the bonus amount credited to users when they claim their Starter Trade.</p>
                  <label className="mt-2 block text-sm font-medium">Starter Bonus Gift Amount ($)
                    <input
                      value={draft.bonusGiftCents == null ? "10" : (draft.bonusGiftCents / 100).toString()}
                      onChange={(event) => setDraft({ ...draft, bonusGiftCents: Math.round(Number(event.target.value || 0) * 100) })}
                      inputMode="decimal"
                      className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-base sm:text-sm"
                      placeholder="e.g. 10.00"
                    />
                  </label>
                </div>
              ) : null}
              <label className="text-sm font-medium">Status
                <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminLevel["status"] })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm">
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
              <label className="text-sm font-medium">Expiry Behavior
                <select value={draft.expiry} onChange={(event) => setDraft({ ...draft, expiry: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm">
                  <option>Keep balance</option>
                  <option>Pause cycle</option>
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDraft(current)} className="h-11 rounded-xl border border-line px-4 text-sm font-semibold">Reset</button>
              <button type="button" onClick={save} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Save Changes</button>
            </div>
          </article>
        </div>
      ) : null}
    </div>
  );
}

function NumberField({ label, value, onChange, placeholder }: { label: string; value: number | null; onChange: (value: number | null) => void; placeholder?: string }) {
  return (
    <label className="text-sm font-medium">{label}
      <input value={value == null ? "" : value / 100} onChange={(event) => onChange(event.target.value === "" ? null : Math.round(Number(event.target.value) * 100))} inputMode="decimal" placeholder={placeholder || "Amount in dollars"} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
    </label>
  );
}
