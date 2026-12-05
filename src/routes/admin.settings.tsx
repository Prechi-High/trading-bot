import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { activateTelegramMiniAppFn, getTelegramPlatformStatusFn, saveTelegramPlatformConfigFn } from "@/lib/telegram";
import { AdminBrief, Field, inputClass } from "@/components/admin/bits";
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

  const [telegramStatus, setTelegramStatus] = useState<Awaited<ReturnType<typeof getTelegramPlatformStatusFn>> | null>(null);
  const [telegramToken, setTelegramToken] = useState("");
  const [telegramUrl, setTelegramUrl] = useState("");
  const [telegramButtonText, setTelegramButtonText] = useState("Open Ally Invest");
  const [telegramBusy, setTelegramBusy] = useState(false);

  useEffect(() => {
    void getTelegramPlatformStatusFn().then((status) => {
      setTelegramStatus(status);
      setTelegramUrl(status.miniAppUrl || window.location.origin);
      setTelegramButtonText(status.menuButtonText || "Open Ally Invest");
    });
  }, []);

  async function saveTelegram() {
    setTelegramBusy(true);
    try {
      const result = await saveTelegramPlatformConfigFn({
        data: {
          webAccessEnabled: telegramStatus?.webAccessEnabled ?? true,
          miniAppUrl: telegramUrl.trim() || window.location.origin,
          menuButtonText: telegramButtonText.trim() || "Open Ally Invest",
          botToken: telegramToken.trim() || undefined,
        },
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setTelegramToken("");
      const status = await getTelegramPlatformStatusFn();
      setTelegramStatus(status);
      toast.success(status.botUsername ? `Telegram bot @${status.botUsername} verified and saved.` : "Telegram settings saved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save Telegram settings.");
    } finally {
      setTelegramBusy(false);
    }
  }

  async function activateTelegram() {
    setTelegramBusy(true);
    try {
      const result = await activateTelegramMiniAppFn({
        data: {
          miniAppUrl: telegramUrl.trim() || window.location.origin,
          menuButtonText: telegramButtonText.trim() || "Open Ally Invest",
        },
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const status = await getTelegramPlatformStatusFn();
      setTelegramStatus(status);
      toast.success(`Telegram Mini App activated for @${result.botUsername}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not activate Telegram Mini App.");
    } finally {
      setTelegramBusy(false);
    }
  }

  async function toggleWebAccess(enabled: boolean) {
    setTelegramBusy(true);
    try {
      const result = await saveTelegramPlatformConfigFn({
        data: {
          webAccessEnabled: enabled,
          miniAppUrl: telegramUrl.trim() || window.location.origin,
          menuButtonText: telegramButtonText.trim() || "Open Ally Invest",
        },
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const status = await getTelegramPlatformStatusFn();
      setTelegramStatus(status);
      toast.success(enabled ? "Web access enabled." : "Web access disabled. Telegram Mini App users remain allowed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update web access.");
    } finally {
      setTelegramBusy(false);
    }
  }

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
      <article className="rounded-3xl border border-brand/30 bg-brand-mist p-4 sm:p-5 lg:col-span-2">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Platform access</p>
            <h2 className="mt-1 font-semibold">Telegram Mini App</h2>
            <p className="mt-1 text-sm text-slate">Telegram users authenticate from signed init data. Web access can remain enabled during testing and be switched off later without changing the Mini App.</p>
          </div>
          <span className={"inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold " + (telegramStatus?.telegramEnabled ? "bg-success/10 text-success" : "bg-slate/10 text-slate")}>
            {telegramStatus?.telegramEnabled ? "Telegram active" : "Telegram not active"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Bot token (stored encrypted on the server)">
            <input className={inputClass} type="password" value={telegramToken} onChange={(e) => setTelegramToken(e.target.value)} placeholder={telegramStatus?.configured ? "Token already saved — paste a new one to replace it" : "Paste BotFather bot token"} autoComplete="off" />
          </Field>
          <Field label="Mini App URL">
            <input className={inputClass} value={telegramUrl} onChange={(e) => setTelegramUrl(e.target.value)} placeholder="https://your-app.example.com" />
          </Field>
          <Field label="Telegram menu button text">
            <input className={inputClass} value={telegramButtonText} onChange={(e) => setTelegramButtonText(e.target.value)} maxLength={64} />
          </Field>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <p className="text-xs font-semibold text-slate">Current bot</p>
            <p className="mt-1 font-semibold">{telegramStatus?.botUsername ? "@" + telegramStatus.botUsername : "Not configured"}</p>
            <p className="mt-1 text-xs text-slate">The token is never sent back to the browser after saving.</p>
          </div>
        </div>
        <div className="mt-4 rounded-2xl border border-line bg-surface p-3 text-sm">
          <p className="font-semibold">How this works</p>
          <p className="mt-1 text-slate">Telegram opens the app with signed init data. The server verifies it, creates or finds the Telegram user, creates the normal trading account state, and starts a server-side session. No email/password form is required.</p>
          <p className="mt-2 text-xs text-slate">Telegram's official Mini App flow requires server-side validation of initData; initDataUnsafe must not be trusted directly. The Activate button configures the bot's menu button to open this URL.</p>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" disabled={telegramBusy} onClick={saveTelegram} className="h-11 rounded-xl border border-brand px-4 text-sm font-semibold text-brand disabled:opacity-50">{telegramBusy ? "Saving..." : "Save & Verify Bot"}</button>
          <button type="button" disabled={telegramBusy || !telegramStatus?.configured} onClick={activateTelegram} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface disabled:opacity-50">{telegramBusy ? "Activating..." : "Activate Mini App"}</button>
          <button type="button" disabled={telegramBusy} onClick={() => toggleWebAccess(!(telegramStatus?.webAccessEnabled ?? true))} className={"h-11 rounded-xl border px-4 text-sm font-semibold disabled:opacity-50 " + ((telegramStatus?.webAccessEnabled ?? true) ? "border-danger text-danger" : "border-success text-success")}>
            {(telegramStatus?.webAccessEnabled ?? true) ? "Disable Web Access" : "Enable Web Access"}
          </button>
        </div>
        <AdminBrief example={(telegramStatus?.webAccessEnabled ?? true) ? "Web users can still open the normal site while you test Telegram. Turning this off makes the user application require Telegram init data." : "Normal browser access is blocked. A user who opens the app inside Telegram is verified and admitted automatically."}>This is the platform switch. Keep Web Access enabled while testing; when you are ready for Telegram-only access, disable it here.</AdminBrief>
      </article>

        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal minimum</h2>
          <p className="mb-3 text-sm text-slate">Smallest play-money amount a member can remove from the balance.</p>
          <AdminBrief example={`If the minimum is ${(settings.minWithdrawCents / 100).toFixed(2)}, a $5 withdrawal is blocked while a $50 withdrawal can continue.`}>Controls the smallest simulated withdrawal a member is allowed to submit.</AdminBrief>
          <div className="mt-3"><Field label="Minimum (USD)">
            <input className={inputClass} inputMode="decimal" value={(settings.minWithdrawCents / 100).toFixed(2)} onChange={(event) => update({ minWithdrawCents: Math.round(Number(event.target.value || 0) * 100) })} />
          </Field></div>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal eligibility rule</h2>
          <p className="mb-3 text-sm text-slate">Choose which level rule must pass before a member can enter a withdrawal address.</p>
          <AdminBrief example={settings.withdrawalGateMode === "minimum_level" ? `A Level ${settings.withdrawalMinimumLevel} member can proceed if the withdrawal also meets the minimum amount.` : "A member must activate the next level before the withdrawal flow can continue."}>Controls the level requirement a member must satisfy before the withdrawal flow lets them continue.</AdminBrief>
          <div className="mt-3"><label className="block text-sm font-medium">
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
          <p className="mt-2 text-xs text-slate">The member must also meet the minimum withdrawal amount before proceeding.</p></div>
          <AdminBrief example={settings.withdrawalGateMode === "minimum_level" ? "Only members at or above the configured minimum level can continue." : "The next level above the member's current level must be activated first."}>The setting is a gate: it changes who is allowed to reach the withdrawal-address step.</AdminBrief>
        </article>

        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5 lg:col-span-2">
          <h2 className="font-semibold">Bonus Task on Withdrawal</h2>
          <p className="mb-3 text-sm text-slate">Optional extra payment step shown after address entry for selected levels. Dummy only — no real money moves.</p>
          <AdminBrief example={settings.bonusTask?.amountType === "fixed" ? `A fixed ${((settings.bonusTask?.fixedCents || 0) / 100).toFixed(2)} task is shown to selected levels.` : `At ${settings.bonusTask?.percent ?? 50}% of the selected basis, a $100 example produces a ${(100 * ((settings.bonusTask?.percent ?? 50) / 100)).toFixed(2)} task.`}>Controls the optional simulated task shown during withdrawal for selected levels.</AdminBrief>
          <div className="mt-3"><label className="flex items-center gap-2 text-sm font-medium">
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
          </div></div>
        </article>

        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="font-semibold">Withdrawal fee</h2>
          <AdminBrief example="If a member withdraws $100, the system does not ask them to send another amount to unlock it. Any real provider fee would be disclosed separately.">Explains the fee behavior so an admin does not accidentally create an unlock-payment flow.</AdminBrief>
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
          <AdminBrief example={settings.withdrawalNetworks[0] ? `When ${settings.withdrawalNetworks[0].name} is enabled, members can choose it and their address is checked against the configured pattern.` : "Add a network to make it available to members."}>Controls the withdrawal networks members can select and the basic address validation used before submission.</AdminBrief>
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
          <AdminBrief example={`If this is set to ${settings.maxTasksPerDay}, a member can have at most ${settings.maxTasksPerDay} active custom tasks in the relevant flow.`}>Limits how many custom tasks can be assigned to one member.</AdminBrief>
          <div className="mt-3"><Field label="Max tasks per user">
            <input className={inputClass} inputMode="numeric" value={settings.maxTasksPerDay} onChange={(event) => update({ maxTasksPerDay: Math.max(1, Math.min(3, Number(event.target.value) || 1)) })} />
          </Field></div>
          <p className="mt-2 text-xs text-slate">Capped at 3, matching the assign screen.</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="mb-3 font-semibold">Cycle reset</h2>
          <AdminBrief example={`With a reset time of ${settings.resetTime}, the next cycle boundary is evaluated at that UTC time.`}>Defines when the simulated cycle day rolls over.</AdminBrief>
          <div className="mt-3"><Field label="Reset time (UTC)">
            <input className={inputClass} value={settings.resetTime} onChange={(event) => update({ resetTime: event.target.value })} />
          </Field></div>
          <p className="mt-2 text-xs text-slate">The member desk already resets on the UTC day boundary.</p>
        </article>
        <article className="space-y-3 rounded-3xl border border-line bg-surface p-4 text-sm sm:p-5">
          <h2 className="font-semibold">Other rules</h2>
          <AdminBrief example={settings.requireReview ? "A withdrawal stays pending until an admin reviews and approves it." : "The review gate is disabled, so the workflow can move without that extra review step."}>These switches change platform-wide behavior rather than a single user's balance.</AdminBrief>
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
