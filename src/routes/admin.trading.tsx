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
  const saveLevel = useAdmin((s) => s.saveLevel);
  const [selected, setSelected] = useState(2);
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
    toast.success(`${draft.name} saved in this preview`);
  }

  return (
    <div>
      <p className="text-sm text-slate">Trading / Trading Levels / VIP</p>
      <h1 className="font-display text-4xl font-semibold tracking-tight">Trading Levels / VIP</h1>
      <p className="mt-1 text-sm text-slate">Configure the sample levels. Saving updates this admin preview. It does not place market orders.</p>
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {([
          ["levels", "Levels (0 – 5)"],
          ["cycle", "Cycle Settings"],
          ["expiry", "Expiry Rules"],
          ["audit", "Audit History"],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={tab === id ? "h-11 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-surface" : "h-11 shrink-0 rounded-xl border border-line bg-surface px-4 text-sm font-semibold"}>{label}</button>
        ))}
      </div>
      {tab === "audit" ? (
        <ul className="mt-4 space-y-2 text-sm">
          {audit.slice(0, 8).map((row) => (
            <li key={row.id} className="rounded-2xl border border-line bg-surface p-3">{row.id} · {row.note} · {when(row.at)}</li>
          ))}
        </ul>
      ) : null}
      {tab === "cycle" ? <p className="mt-4 rounded-3xl border border-line bg-surface p-5 text-sm text-slate">Cycles in this preview run for the duration set on each level. Changing it here only affects the saved level, not a live market.</p> : null}
      {tab === "expiry" ? <p className="mt-4 rounded-3xl border border-line bg-surface p-5 text-sm text-slate">Expiry behavior is a label stored with the level. It does not close a real position.</p> : null}
      {tab === "levels" ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-2">
            {levels.map((level) => (
              <button key={level.id} type="button" onClick={() => pick(level)} className={level.id === draft.id ? "flex w-full items-center justify-between rounded-2xl border border-brand bg-brand-soft p-4 text-left" : "flex w-full items-center justify-between rounded-2xl border border-line bg-surface p-4 text-left"}>
                <span>
                  <span className="block font-semibold">Level {level.id} · {level.tier}</span>
                  <span className="block text-xs text-slate">{level.minCents == null ? "No minimum" : `Min $${(level.minCents / 100).toLocaleString()}`} · {level.maxCents == null ? "No maximum" : `Max $${(level.maxCents / 100).toLocaleString()}`}</span>
                </span>
                <span className={level.status === "Active" ? "text-xs font-semibold text-success" : "text-xs font-semibold text-slate"}>{level.status}</span>
              </button>
            ))}
          </div>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="text-xl font-semibold">Level {draft.id} Configuration</h2>
            <p className="text-sm text-slate">{draft.tier}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <NumberField label="Minimum Deposit" value={draft.minCents} onChange={(value) => setDraft({ ...draft, minCents: value })} />
              <NumberField label="Maximum Deposit" value={draft.maxCents} onChange={(value) => setDraft({ ...draft, maxCents: value })} />
              <label className="text-sm font-medium">Daily Rate (%)
                <input value={(draft.rateBps / 100).toString()} onChange={(event) => setDraft({ ...draft, rateBps: Math.round(Number(event.target.value || 0) * 100) })} className="mt-1 h-11 w-full rounded-xl border border-line px-3" />
              </label>
              <label className="text-sm font-medium">Cycle Duration (days)
                <input value={draft.durationDays} onChange={(event) => setDraft({ ...draft, durationDays: Number(event.target.value || 0) })} className="mt-1 h-11 w-full rounded-xl border border-line px-3" />
              </label>
              <label className="text-sm font-medium">Status
                <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AdminLevel["status"] })} className="mt-1 h-11 w-full rounded-xl border border-line px-3">
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </label>
              <label className="text-sm font-medium">Expiry Behavior
                <select value={draft.expiry} onChange={(event) => setDraft({ ...draft, expiry: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-line px-3">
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

function NumberField({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <label className="text-sm font-medium">{label}
      <input value={value == null ? "" : value / 100} onChange={(event) => onChange(event.target.value === "" ? null : Math.round(Number(event.target.value) * 100))} placeholder="Amount in dollars" className="mt-1 h-11 w-full rounded-xl border border-line px-3" />
    </label>
  );
}
