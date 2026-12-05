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

        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5 lg:col-span-2">
          <h2 className="font-semibold">Bonus Task on Withdrawal</h2>
          <p className="mb-3 text-sm text-slate">Optional extra payment step shown after address entry for selected levels. Dummy only — no real money moves.</p>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="size-5 accent-brand" checked={settings.bonusTask?.enabled ?? false} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), enabled: e.target.checked } })} />
            Enable bonus task during withdrawal
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Task name">
              <input className={inputClass} value={settings.bonusTask?.name || ""} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), name: e.target.value } })} />
            </Field>
            <div className="sm:col-span-2">
              <p className="text-sm font-medium">Show on levels</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[0,1,2,3,4,5].map((lvl) => {
                  const selected = (settings.bonusTask?.levels || []).includes(lvl);
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => {
                        const cur = new Set(settings.bonusTask?.levels || []);
                        if (cur.has(lvl)) cur.delete(lvl); else cur.add(lvl);
                        update({ bonusTask: { ...(settings.bonusTask || {}), levels: Array.from(cur).sort((a,b)=>a-b) } });
                      }}
                      className={"h-9 rounded-full border px-3 text-sm font-semibold " + (selected ? "border-brand bg-brand text-surface" : "border-line bg-surface")}
                    >
                      Level {lvl}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => update({ bonusTask: { ...(settings.bonusTask || {}), levels: [0,1,2,3,4,5] } })}
                  className="h-9 rounded-full border border-line px-3 text-sm font-semibold"
                >
                  All levels
                </button>
                <button
                  type="button"
                  onClick={() => update({ bonusTask: { ...(settings.bonusTask || {}), levels: [] } })}
                  className="h-9 rounded-full border border-line px-3 text-sm font-semibold"
                >
                  Clear
                </button>
              </div>
            </div>
            <label className="block text-sm">
              Amount type
              <select className={inputClass + " mt-1"} value={settings.bonusTask?.amountType || "percentage"} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), amountType: e.target.value as any } })}>
                <option value="fixed">Fixed amount</option>
                <option value="percentage">Percentage</option>
              </select>
            </label>
            {settings.bonusTask?.amountType === "fixed" ? (
              <Field label="Fixed amount (USD)">
                <input className={inputClass} inputMode="decimal" value={((settings.bonusTask?.fixedCents || 0) / 100).toFixed(2)} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), fixedCents: Math.round(Number(e.target.value || 0) * 100) } })} />
              </Field>
            ) : (
              <>
                <Field label="Percent">
                  <div className="mt-1 flex flex-wrap gap-2">
                    {[10, 20, 30, 50].map((n) => (
                      <button key={n} type="button" onClick={() => update({ bonusTask: { ...(settings.bonusTask || {}), percent: n } })} className={"h-9 rounded-full border px-3 text-sm font-semibold " + ((settings.bonusTask?.percent === n) ? "border-brand bg-brand text-surface" : "border-line")}>{n}%</button>
                    ))}
                  </div>
                  <input className={inputClass + " mt-2"} inputMode="numeric" placeholder="Custom percent" value={settings.bonusTask?.percent ?? 50} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), percent: Math.max(0, Number(e.target.value) || 0) } })} />
                </Field>
                <label className="block text-sm">
                  Percentage of
                  <select className={inputClass + " mt-1"} value={settings.bonusTask?.percentBasis || "total_deposit"} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), percentBasis: e.target.value as any } })}>
                    <option value="total_deposit">Total deposit</option>
                    <option value="withdrawal_amount">Withdrawal amount</option>
                    <option value="current_balance">Current withdrawable balance</option>
                    <option value="total_trading">Total trading amount</option>
                  </select>
                </label>
              </>
            )}
            <label className="block text-sm">
              Reward type
              <select className={inputClass + " mt-1"} value={settings.bonusTask?.rewardType || "multiplier"} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), rewardType: e.target.value as any } })}>
                <option value="multiplier">Multiplier (e.g. 4×)</option>
                <option value="fixed">Fixed reward amount</option>
              </select>
            </label>
            {(settings.bonusTask?.rewardType || "multiplier") === "fixed" ? (
              <Field label="Fixed reward (USD)">
                <input className={inputClass} inputMode="decimal" value={((settings.bonusTask?.rewardFixedCents || 0) / 100).toFixed(2)} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), rewardFixedCents: Math.round(Number(e.target.value || 0) * 100) } })} />
              </Field>
            ) : (
              <>
                <Field label="Reward multiplier (default 4×)">
                  <div className="mt-1 flex flex-wrap gap-2">
                    {[2, 3, 4, 5, 6].map((n) => (
                      <button key={n} type="button" onClick={() => update({ bonusTask: { ...(settings.bonusTask || {}), rewardMultiplier: n } })} className={"h-9 rounded-full border px-3 text-sm font-semibold " + ((settings.bonusTask?.rewardMultiplier === n) ? "border-brand bg-brand text-surface" : "border-line")}>{n}×</button>
                    ))}
                  </div>
                  <input className={inputClass + " mt-2"} inputMode="numeric" value={settings.bonusTask?.rewardMultiplier ?? 4} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), rewardMultiplier: Math.max(1, Number(e.target.value) || 4) } })} />
                </Field>
                <label className="block text-sm">
                  Multiplier based on
                  <select className={inputClass + " mt-1"} value={settings.bonusTask?.rewardBasis || "withdrawal_amount"} onChange={(e) => update({ bonusTask: { ...(settings.bonusTask || {}), rewardBasis: e.target.value as any } })}>
                    <option value="withdrawal_amount">Amount they are about to withdraw</option>
                    <option value="total_deposit">Total deposit</option>
                    <option value="current_balance">Current withdrawable balance</option>
                    <option value="total_trading">Total trading amount</option>
                  </select>
                </label>
              </>
            )}
          </div>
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
