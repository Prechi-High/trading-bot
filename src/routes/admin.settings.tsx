import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Field, inputClass } from "@/components/admin/bits";
import { useAdmin } from "@/lib/admin/store";

export const Route = createFileRoute("/admin/settings")({
  component: SettingsAdmin,
});

function SettingsAdmin() {
  const settings = useAdmin((s) => s.settings);
  const saved = useAdmin((s) => s.savedSettings);
  const update = useAdmin((s) => s.updateSettings);
  const save = useAdmin((s) => s.saveSettings);
  const reset = useAdmin((s) => s.resetSettings);
  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);

  return (
    <div>
      <p className="text-xs text-slate sm:text-sm">System / Platform Settings</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Platform Settings</h1>
      <p className="mt-1 text-sm text-slate">Rules for this preview. Payment networks and provider API keys are not used.</p>
      <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-2">
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal minimum</h2>
          <p className="mb-3 text-sm text-slate">Smallest play-money amount a member can remove from the balance.</p>
          <Field label="Minimum (USD)">
            <input className={inputClass} inputMode="decimal" value={(settings.minWithdrawCents / 100).toFixed(2)} onChange={(event) => update({ minWithdrawCents: Math.round(Number(event.target.value || 0) * 100) })} />
          </Field>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal fee</h2>
          <p className="mt-2 text-sm text-slate">Fee is fixed at $0. A fee is not collected to release a withdrawal, and there is no wallet to pay.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Networks</h2>
          <p className="mt-2 text-sm text-slate">TRC20, BEP20, and other chains are not connected. Deposits and withdrawals stay inside the simulation.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="mb-3 font-semibold">Task rules</h2>
          <Field label="Max tasks per user">
            <input className={inputClass} inputMode="numeric" value={settings.maxTasksPerDay} onChange={(event) => update({ maxTasksPerDay: Math.max(1, Math.min(3, Number(event.target.value) || 1)) })} />
          </Field>
          <p className="mt-2 text-xs text-slate">Capped at 3, matching the assign screen.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="mb-3 font-semibold">Cycle reset</h2>
          <Field label="Reset time (UTC)">
            <input className={inputClass} value={settings.resetTime} onChange={(event) => update({ resetTime: event.target.value })} />
          </Field>
          <p className="mt-2 text-xs text-slate">The member desk already resets on the UTC day boundary.</p>
        </article>
        <article className="space-y-3 rounded-3xl border border-line bg-surface p-4 text-sm sm:p-5">
          <h2 className="font-semibold">Other rules</h2>
          <Toggle label="Require a review before a withdrawal is marked completed" checked={settings.requireReview} onChange={(requireReview) => update({ requireReview })} />
          <Toggle label="Show announcements inside the desk" checked={settings.announcements} onChange={(announcements) => update({ announcements })} />
          <div className="border-t border-line pt-3">
            <Toggle label="Debug mode — allow repeated earning claims for testing" checked={settings.debugMode} onChange={(debugMode) => update({ debugMode })} />
            <p className="mt-1 text-xs text-slate">
              When enabled, the server allows multiple earning collections on the same WAT calendar day. Keep this off for normal member use.
            </p>
          </div>
          <p className="text-slate">No payment provider is connected. Binance, Tron, and custom endpoints are not configured.</p>
        </article>
      </div>
      <div className="mt-4 flex flex-col gap-3 rounded-3xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">{dirty ? "You have unsaved changes." : "All changes are saved in this browser."}</p>
        <div className="flex gap-2">
          <button type="button" onClick={reset} className="h-11 flex-1 rounded-xl border border-line px-4 text-sm font-semibold sm:flex-none">Reset</button>
          <button type="button" onClick={() => { save(); toast.success("Settings saved on this device"); }} className="h-11 flex-1 rounded-xl bg-brand px-4 text-sm font-semibold text-surface sm:flex-none">Save changes</button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span>{label}</span>
      <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}
