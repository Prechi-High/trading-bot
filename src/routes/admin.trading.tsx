import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AdminBrief, when } from "@/components/admin/bits";
import { useAdmin, type AdminLevel } from "@/lib/admin/store";
import { claimCyclePayoutFn } from "@/lib/tradebot/storage";

export const Route = createFileRoute("/admin/trading")({
  component: TradingAdmin,
});


const TIME_OPTIONS = Array.from({ length: 48 }, (_, index) => {
  const hour = Math.floor(index / 2);
  const minute = index % 2 === 0 ? "00" : "30";
  const value = `${String(hour).padStart(2, "0")}:${minute}`;
  const hour12 = hour % 12 || 12;
  const suffix = hour < 12 ? "AM" : "PM";
  return { value, label: `${hour12}:${minute} ${suffix}` };
});

function timeLabel(value: string) {
  const [h, m] = value.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return value;
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function TradingAdmin() {
  const levels = useAdmin((s) => s.levels);
  const audit = useAdmin((s) => s.audit);
  const users = useAdmin((s) => s.users);
  const hydrateFromServer = useAdmin((s) => s.hydrateFromServer);
  const saveLevel = useAdmin((s) => s.saveLevel);
  const createLevel = useAdmin((s) => s.createLevel);
  const [selected, setSelected] = useState(() => levels[0]?.id ?? 0);
  const current = levels.find((level) => level.id === selected) ?? levels[0];
  const [draft, setDraft] = useState<AdminLevel>(current);
  const [debugUser, setDebugUser] = useState("");
  const [tab, setTab] = useState<"levels" | "general" | "cycle" | "expiry" | "audit">("levels");
  const settings = useAdmin((state) => state.settings);
  const updateSettings = useAdmin((state) => state.updateSettings);
  const saveSettings = useAdmin((state) => state.saveSettings);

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
      <p className="text-xs text-slate sm:text-sm">Trading / Trading Levels</p>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-4xl">Trading Levels</h1>
      <p className="mt-1 text-sm text-slate">Configure plan deposit ranges, daily rates, and cycle durations.</p>
      <AdminBrief example={`For example, a ${draft.rateBps / 100}% daily rate on $1,000 produces about ${(1000 * draft.rateBps / 10000).toFixed(2)} per earning event before the cycle ends.`}>This page controls what each trading level costs, earns, how long it runs, and when earnings settle. The preview below uses the currently selected level.</AdminBrief>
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
          ["general", "General Settings"],
          ["cycle", "Cycle Settings"],
          ["expiry", "Expiry Rules"],
          ["audit", "Audit History"],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={tab === id ? "h-11 shrink-0 whitespace-nowrap rounded-xl bg-brand px-4 text-sm font-semibold text-surface" : "h-11 shrink-0 whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-sm font-semibold"}>{label}</button>
        ))}
        </div>
      </div>
      {tab === "audit" ? (
        <ul className="mt-4 space-y-2 text-sm">
          {audit.length === 0 ? <li className="rounded-2xl border border-line bg-surface p-4 text-slate">No audit events recorded yet.</li> : audit.slice(0, 8).map((row) => (
            <li key={row.id} className="rounded-2xl border border-line bg-surface p-3">{row.id} · {row.note} · {when(row.at)}</li>
          ))}
        </ul>
      ) : null}
      {tab === "general" ? <GeneralEarningSettings /> : null}
      {tab === "cycle" ? <div className="mt-4 space-y-4"><p className="rounded-3xl border border-line bg-surface p-4 text-sm text-slate sm:p-5">Trading cycles settle earnings using server time. The configured WAT schedule is authoritative.</p><div className="rounded-3xl border border-amber-300/40 bg-amber-50 p-4"><label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={settings.debugMode} onChange={(event) => updateSettings({ debugMode: event.target.checked })} /> Enable Debug Mode</label><p className="mt-1 text-xs text-slate">Testing only. Enable this before using the debug settlement path.</p><button type="button" onClick={() => { saveSettings(); toast.success("Debug mode saved"); }} className="mt-3 h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Save Debug Setting</button><div className="mt-4 border-t border-amber-300/40 pt-4"><p className="text-sm font-semibold">Debug settlement</p><p className="mt-1 text-xs text-slate">Select a user with an active cycle, then simulate elapsed days without changing the real server clock.</p><select value={debugUser || users[0]?.email || ""} onChange={(event) => setDebugUser(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm"><option value="">Select user</option>{users.map((user) => <option key={user.email} value={user.email}>{user.name} · {user.email}</option>)}</select><div className="mt-2 flex flex-wrap gap-2">{[1,2,7].map((days) => <button key={days} type="button" disabled={!settings.debugMode || !(debugUser || users[0]?.email)} onClick={async () => { const email = debugUser || users[0]?.email; if (!email) return; let totalIncome = 0; for (let index = 0; index < days; index += 1) { const result = await claimCyclePayoutFn({ data: { ownerKey: email, debugDays: 1 } }); if (!result.ok) { toast.error(result.error); return; } totalIncome += Number(result.income || 0); if (result.expired) break; } await hydrateFromServer(); toast.success(`Simulated ${days} day${days === 1 ? "" : "s"} for ${email}. ${totalIncome / 100} earned.`); }} className="h-10 rounded-xl border border-brand px-3 text-sm font-semibold disabled:opacity-50">+{days} day{days === 1 ? "" : "s"}</button>)}</div></div></div></div> : null}
      {tab === "expiry" ? <p className="mt-4 rounded-3xl border border-line bg-surface p-4 text-sm text-slate sm:p-5">Expiry behavior determines what happens when a plan completes its cycle duration.</p> : null}
      {tab === "levels" ? (
        <div className="mt-4 grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-1">
            {levels.map((level) => (
              <button key={level.id} type="button" onClick={() => pick(level)} className={level.id === draft.id ? "flex w-full flex-col justify-between gap-1 rounded-2xl border border-brand bg-brand-soft p-3.5 text-left sm:flex-row sm:items-center sm:p-4" : "flex w-full flex-col justify-between gap-1 rounded-2xl border border-line bg-surface p-3.5 text-left sm:flex-row sm:items-center sm:p-4"}>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold sm:text-base">{level.name}</span>
                  <span className="block truncate text-xs text-slate tabular-nums">{level.minCents == null ? "No min" : `Min $${(level.minCents / 100).toLocaleString()}`} · {level.maxCents == null ? "No max" : `Max $${(level.maxCents / 100).toLocaleString()}`}</span>
                </span>
                <span className={level.status === "Active" ? "text-xs font-semibold text-success" : "text-xs font-semibold text-slate"}>{level.status}</span>
              </button>
            ))}
          </div>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="text-lg font-semibold sm:text-xl">{draft.name} Configuration</h2>
            <div className="mt-3"><AdminBrief example={`A ${draft.name} plan with a ${draft.minCents == null ? "no minimum" : "$" + (draft.minCents / 100).toLocaleString()}'}${draft.maxCents == null ? "" : " to $" + (draft.maxCents / 100).toLocaleString()} and ${draft.rateBps / 100}% rate runs for ${draft.durationDays} days.`}>Changing these fields changes the plan members see and the earning math used by active cycles.</AdminBrief></div>
            <p className="text-sm text-slate">{draft.tier || draft.name}</p>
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
              <div className="sm:col-span-2 rounded-2xl border border-line bg-surface p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">Earning Schedule</p>
                <p className="mt-0.5 text-xs text-slate">Choose whether this level follows General Settings or uses its own schedule. All settlement timing is enforced on the server in WAT.</p>
                <label className="mt-3 flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={draft.useGlobalEarningSchedule !== false} onChange={(event) => setDraft({ ...draft, useGlobalEarningSchedule: event.target.checked })} /> Use General Settings for this level</label>
                <label className="mt-2 block text-sm font-medium">Settlement Mode
                  <select value={draft.earningSchedule?.mode ?? "once_daily"} onChange={(event) => setDraft({ ...draft, earningSchedule: { ...(draft.earningSchedule ?? {}), mode: event.target.value as "once_daily" | "times_per_day" | "unlimited" } })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm">
                    <option value="once_daily">Once per day</option>
                    <option value="times_per_day">Multiple times per day</option>
                    <option value="unlimited">Unlimited / interval</option>
                  </select>
                </label>
                {(draft.earningSchedule?.mode ?? "once_daily") === "once_daily" ? <label className="mt-2 block text-sm font-medium">Daily settlement time (WAT)
  <input type="time" step="60" value={draft.earningSchedule?.payoutTimeWAT ?? "13:00"} onChange={(event) => setDraft({ ...draft, earningSchedule: { ...(draft.earningSchedule ?? {}), mode: "once_daily", payoutTimeWAT: event.target.value } })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
  <span className="mt-1 block text-xs text-slate">Enter any minute, for example 07:13 or 19:48 WAT.</span>
</label> : null}
                {(draft.earningSchedule?.mode ?? "once_daily") === "times_per_day" ? <label className="mt-2 block text-sm font-medium">Settlement times (WAT, comma separated)<input value={(draft.earningSchedule?.payoutTimesWAT ?? ["09:00", "13:00", "18:00"]).join(", ")} onChange={(event) => setDraft({ ...draft, earningSchedule: { ...(draft.earningSchedule ?? {}), mode: "times_per_day", payoutTimesWAT: event.target.value.split(",").map((value) => value.trim()).filter(Boolean) } })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" placeholder="09:00, 13:00, 18:00" /></label> : null}
                {(draft.earningSchedule?.mode ?? "once_daily") === "unlimited" ? <label className="mt-2 block text-sm font-medium">Minimum interval (minutes)<input type="number" min="1" value={draft.earningSchedule?.intervalMinutes ?? 60} onChange={(event) => setDraft({ ...draft, earningSchedule: { ...(draft.earningSchedule ?? {}), mode: "unlimited", intervalMinutes: Math.max(1, Number(event.target.value || 60)) } })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" /></label> : null}
              </div>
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

function GeneralEarningSettings() {
  const settings = useAdmin((state) => state.settings);
  const updateSettings = useAdmin((state) => state.updateSettings);
  const saveSettings = useAdmin((state) => state.saveSettings);
  const schedule = settings.globalEarningSchedule;
  const update = (patch: Partial<typeof schedule>) => updateSettings({ globalEarningSchedule: { ...schedule, ...patch } });
  return (
    <div className="mt-4 rounded-3xl border border-line bg-surface p-4 sm:p-5">
      <AdminBrief example={schedule.enabled ? `With a ${schedule.frequency} schedule at ${timeLabel(schedule.payoutTimeWAT || "13:00")} WAT, an eligible $1,000 account gets an earning event at that configured cadence.` : "No global schedule is applied; levels use their own schedules."}>The General Schedule is a shared timing rule for levels that opt into it.</AdminBrief>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-lg font-semibold sm:text-xl">General Earning Schedule</h2><p className="mt-1 text-sm text-slate">One server-enforced schedule for all active levels. Levels can opt out and use their own schedule.</p></div>
        <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={schedule.enabled} onChange={(event) => update({ enabled: event.target.checked })} /> Enable General Schedule</label>
      </div>
      {schedule.enabled ? (
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Earning Frequency
            <select
              value={schedule.frequency}
              onChange={(event) => update({ frequency: event.target.value as typeof schedule.frequency })}
              className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm"
            >
              <option value="daily">Every day</option>
              <option value="every_n_days">Custom term (every N days)</option>
              <option value="weekly">Every week</option>
            </select>
          </label>
          {schedule.frequency === "every_n_days" ? (
            <label className="text-sm font-medium">Custom earning term (days)
              <input
                type="number"
                min="1"
                max="3650"
                value={schedule.intervalDays ?? 2}
                onChange={(event) => update({ intervalDays: Math.max(1, Math.min(3650, Number(event.target.value || 1))) })}
                className="mt-1 h-11 w-full rounded-xl border border-line bg-surface px-3 text-base sm:text-sm"
                placeholder="e.g. 2, 5, 10, 30"
              />
              <span className="mt-1 block text-xs text-slate">The earning is released once after each custom number of days.</span>
            </label>
          ) : null}
          {schedule.frequency === "weekly" ? <label className="text-sm font-medium">Weekday
            <select value={schedule.weekday ?? 1} onChange={(event) => update({ weekday: Number(event.target.value) })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm">
              {["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map((day,index) => <option key={day} value={index}>{day}</option>)}
            </select>
          </label> : null}
          <label className="text-sm font-medium">Earning Time (WAT)
            <input type="time" step="60" value={schedule.payoutTimeWAT || "13:00"} onChange={(event) => update({ payoutTimeWAT: event.target.value })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
            <span className="mt-1 block text-xs text-slate">Set any exact minute, for example 07:13, 07:18 or 19:42 WAT.</span>
          </label>
          {schedule.frequency === "every_n_days" && (schedule.intervalDays ?? 2) >= 31 ? <label className="text-sm font-medium">Custom number of days
            <input type="number" min="1" max="365" value={schedule.intervalDays ?? 31} onChange={(event) => update({ intervalDays: Math.max(1, Math.min(365, Number(event.target.value || 1))) })} className="mt-1 h-11 w-full rounded-xl border border-line px-3 text-base sm:text-sm" />
          </label> : null}
          <div className="sm:col-span-2 rounded-2xl border border-brand/20 bg-brand-soft/40 p-3 text-sm"><strong>Applies to:</strong> Every active level whose “Use General Settings” switch is enabled. Any level switched off remains level-based.</div>
          <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-line p-3"><span className="text-sm text-slate">Server time: <strong className="text-ink">{timeLabel(schedule.payoutTimeWAT || "13:00")} WAT</strong></span><button type="button" onClick={() => { saveSettings(); toast.success("General earning schedule saved"); }} className="h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-surface">Save General Setting</button></div>
        </div>
      ) : <div className="mt-4 rounded-2xl border border-line bg-muted p-4 text-sm text-slate">General schedule is disabled. Every level will use its own level-based earning schedule.</div>}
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
