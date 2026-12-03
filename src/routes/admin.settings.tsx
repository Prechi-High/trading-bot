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

  function updateNetwork(index: number, patch: Partial<(typeof settings.withdrawalNetworks)[number]>) {
    update({
      withdrawalNetworks: settings.withdrawalNetworks.map((network, itemIndex) =>
        itemIndex === index ? { ...network, ...patch } : network,
      ),
    });
  }

  function addNetwork() {
    update({
      withdrawalNetworks: [
        ...settings.withdrawalNetworks,
        {
          id: "network_" + Date.now(),
          name: "New network",
          addressPattern: "^.+$",
          enabled: true,
        },
      ],
    });
  }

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
          <h2 className="font-semibold">Withdrawal eligibility rule</h2>
          <p className="mb-3 text-sm text-slate">Choose which level rule must pass before a member can enter a withdrawal address.</p>
          <label className="block text-sm font-medium">
            Active rule
            <select
              className={inputClass + " mt-1"}
              value={settings.withdrawalGateMode}
              onChange={(event) => update({ withdrawalGateMode: event.target.value as "minimum_level" | "next_level" })}
            >
              <option value="minimum_level">Minimum level — Level 1+ can withdraw</option>
              <option value="next_level">Next level — activate one level above current</option>
            </select>
          </label>
          {settings.withdrawalGateMode === "minimum_level" ? (
            <Field label="Minimum level">
              <input className={inputClass} inputMode="numeric" min={0} type="number" value={settings.withdrawalMinimumLevel} onChange={(event) => update({ withdrawalMinimumLevel: Math.max(0, Math.floor(Number(event.target.value) || 0)) })} />
            </Field>
          ) : null}
          <p className="mt-2 text-xs text-slate">The member must also meet the minimum withdrawal amount before proceeding.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal fee</h2>
          <p className="mt-2 text-sm text-slate">No separate payment is required to unlock or release a withdrawal. Any real provider/network fee should be disclosed and deducted transparently when a provider is connected.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Withdrawal networks</h2>
              <p className="mt-1 text-sm text-slate">Configure which networks members can choose and the address format used for basic validation.</p>
            </div>
            <button type="button" onClick={addNetwork} className="h-10 rounded-xl border border-line px-3 text-sm font-semibold">Add network</button>
          </div>
          <div className="mt-4 space-y-3">
            {settings.withdrawalNetworks.map((network, index) => (
              <div key={network.id} className="grid gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end">
                <Field label="Name">
                  <input className={inputClass} value={network.name} onChange={(event) => updateNetwork(index, { name: event.target.value })} />
                </Field>
                <Field label="ID">
                  <input className={inputClass} value={network.id} onChange={(event) => updateNetwork(index, { id: event.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") })} />
                </Field>
                <Field label="Address validation pattern (regex)">
                  <input className={inputClass} value={network.addressPattern} onChange={(event) => updateNetwork(index, { addressPattern: event.target.value })} />
                </Field>
                <label className="flex h-11 items-center justify-between gap-2 rounded-xl border border-line px-3 text-sm">
                  Enabled
                  <input type="checkbox" className="size-5 accent-brand" checked={network.enabled} onChange={(event) => updateNetwork(index, { enabled: event.target.checked })} />
                </label>
              </div>
            ))}
          </div>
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
