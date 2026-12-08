import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { activateTelegramMiniAppFn, getTelegramPlatformStatusFn, saveTelegramPlatformConfigFn } from "@/lib/telegram";
import { AdminBrief, Field, inputClass } from "@/components/admin/bits";
import { useAdmin } from "@/lib/admin/store";
import { getWessPayStatusFn, saveWessPayConfigFn, testWessPayConnectionFn } from "@/lib/tradebot/wesspay-server";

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
  const [wessPayStatus, setWessPayStatus] = useState<Awaited<ReturnType<typeof getWessPayStatusFn>> | null>(null);
  const [wessPayKey, setWessPayKey] = useState("");
  const [wessPayEnabled, setWessPayEnabled] = useState(false);
  const [wessPayNetwork, setWessPayNetwork] = useState<"bitcoin" | "tron" | "bsc">("tron");
  const [wessPayAsset, setWessPayAsset] = useState<"btc" | "trx" | "usdt_trc20" | "bnb" | "usdt_bep20" | "usdc_bep20">("usdt_trc20");
  const [wessPayAppOrigin, setWessPayAppOrigin] = useState("");
  const [wessPayReturnUrl, setWessPayReturnUrl] = useState("");
  const [wessPayBusy, setWessPayBusy] = useState(false);
  const [wessPayAdminPassword, setWessPayAdminPassword] = useState("");
  const [customCheckInDay, setCustomCheckInDay] = useState("");

  useEffect(() => {
    void getWessPayStatusFn().then((status) => {
      setWessPayStatus(status);
      setWessPayEnabled(status.enabled);
      setWessPayNetwork(status.defaultNetwork as typeof wessPayNetwork);
      setWessPayAsset(status.defaultAsset as typeof wessPayAsset);
      setWessPayAppOrigin(status.appOrigin || window.location.origin);
      setWessPayReturnUrl(status.returnUrl || (status.appOrigin ? status.appOrigin + "/deposit" : window.location.origin + "/deposit"));
    }).catch(() => undefined);
  }, []);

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

  function setCheckInPreset(days: number) {
    const existing = new Map((settings.dailyCheckIn?.days ?? []).map((item) => [item.day, item.amountCents]));
    update({
      dailyCheckIn: {
        ...(settings.dailyCheckIn ?? { enabled: true, days: [] }),
        enabled: true,
        days: Array.from({ length: days }, (_, index) => ({
          day: index + 1,
          amountCents: existing.get(index + 1) ?? 50,
        })),
      },
    });
  }

  function addCustomCheckInDay() {
    const day = Math.max(1, Math.floor(Number(customCheckInDay) || 0));
    if (!day) return;
    const current = settings.dailyCheckIn?.days ?? [];
    if (current.some((item) => item.day === day)) return;
    update({
      dailyCheckIn: {
        ...(settings.dailyCheckIn ?? { enabled: true, days: [] }),
        enabled: true,
        days: [...current, { day, amountCents: 50 }].sort((x, y) => x.day - y.day),
      },
    });
    setCustomCheckInDay("");
  }

  function updateCheckInDay(day: number, amountCents: number) {
    update({
      dailyCheckIn: {
        ...(settings.dailyCheckIn ?? { enabled: true, days: [] }),
        days: (settings.dailyCheckIn?.days ?? []).map((item) => item.day === day ? { ...item, amountCents: Math.max(0, amountCents) } : item),
      },
    });
  }

  function removeCheckInDay(day: number) {
    update({
      dailyCheckIn: {
        ...(settings.dailyCheckIn ?? { enabled: true, days: [] }),
        days: (settings.dailyCheckIn?.days ?? []).filter((item) => item.day !== day),
      },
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
      <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5 lg:col-span-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">Payments</p>
            <h2 className="mt-1 font-semibold">WessPay</h2>
            <p className="mt-1 text-sm text-slate">Server-side Merchant API integration. The API key is encrypted before it is stored in Supabase and never sent to the browser after saving.</p>
          </div>
          <span className={"inline-flex w-fit rounded-full px-3 py-1 text-xs font-semibold " + (wessPayStatus?.configured ? "bg-success/10 text-success" : "bg-slate/10 text-slate")}>{wessPayStatus?.configured ? "Configured" : "Not configured"}</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="WessPay Merchant API key">
            <input className={inputClass} type="password" value={wessPayKey} onChange={(e) => setWessPayKey(e.target.value)} placeholder={wessPayStatus?.configured ? "Saved — paste a new key to rotate" : "Paste Merchant API key"} autoComplete="off" />
          </Field>
          <Field label="WessPay configuration password"><p className="mb-2 text-xs text-slate">This is the server-side authorization password configured in Vercel. It is not your WessPay dashboard password or Merchant API key.</p>
            <input className={inputClass} type="password" value={wessPayAdminPassword} onChange={(e) => setWessPayAdminPassword(e.target.value)} placeholder="Required for payment settings" autoComplete="off" />
          </Field>
          <Field label="Default network">
            <select className={inputClass} value={wessPayNetwork} onChange={(e) => {
              const value = e.target.value as typeof wessPayNetwork;
              setWessPayNetwork(value);
              if (value === "tron") setWessPayAsset("usdt_trc20");
              if (value === "bsc") setWessPayAsset("usdt_bep20");
              if (value === "bitcoin") setWessPayAsset("btc");
            }}>
              <option value="tron">TRON</option><option value="bsc">BSC</option><option value="bitcoin">Bitcoin</option>
            </select>
          </Field>
          <Field label="Default asset">
            <select className={inputClass} value={wessPayAsset} onChange={(e) => setWessPayAsset(e.target.value as typeof wessPayAsset)}>
              {wessPayNetwork === "tron" ? <><option value="usdt_trc20">USDT TRC20</option><option value="trx">TRX</option></> : null}
              {wessPayNetwork === "bsc" ? <><option value="usdt_bep20">USDT BEP20</option><option value="usdc_bep20">USDC BEP20</option><option value="bnb">BNB</option></> : null}
              {wessPayNetwork === "bitcoin" ? <option value="btc">BTC</option> : null}
            </select>
          </Field>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Public app URL">
            <input
              className={inputClass}
              value={wessPayAppOrigin}
              onChange={(e) => {
                const value = e.target.value.trim().replace(/\/$/, "");
                setWessPayAppOrigin(value);
                if (!wessPayReturnUrl || wessPayReturnUrl === wessPayAppOrigin + "/deposit") {
                  setWessPayReturnUrl(value ? value + "/deposit" : "");
                }
              }}
              placeholder="https://allyinvest.vercel.app"
              inputMode="url"
              autoComplete="url"
            />
            <p className="mt-1 text-xs text-slate">Change this if the Ally Invest production domain changes. It is independent from Telegram.</p>
          </Field>
          <Field label="Return URL">
            <div className="flex gap-2">
              <input
                className={inputClass + " min-w-0 flex-1"}
                value={wessPayReturnUrl}
                onChange={(e) => setWessPayReturnUrl(e.target.value)}
                placeholder="https://allyinvest.vercel.app/deposit"
                inputMode="url"
              />
              <button
                type="button"
                disabled={!wessPayReturnUrl}
                onClick={async () => {
                  await navigator.clipboard.writeText(wessPayReturnUrl);
                  toast.success("Return URL copied.");
                }}
                className="h-11 shrink-0 rounded-xl border border-line px-3 text-xs font-semibold disabled:opacity-40"
              >
                Copy
              </button>
            </div>
          </Field>
          <div className="sm:col-span-2">
            <Field label="WessPay Callback URL">
              <div className="flex gap-2">
                <input
                  className={inputClass + " min-w-0 flex-1"}
                  value={wessPayStatus?.webhookUrl || ""}
                  readOnly
                  placeholder="Generated when WessPay is saved"
                />
                <button
                  type="button"
                  disabled={!wessPayStatus?.webhookUrl}
                  onClick={async () => {
                    if (!wessPayStatus?.webhookUrl) return;
                    await navigator.clipboard.writeText(wessPayStatus.webhookUrl);
                    toast.success("Callback URL copied.");
                  }}
                  className="h-11 shrink-0 rounded-xl border border-line px-3 text-xs font-semibold disabled:opacity-40"
                >
                  Copy
                </button>
              </div>
              <p className="mt-1 text-xs text-slate">This is the complete webhook URL, including its server-side verification token. Paste the full value into WessPay's Callback URL field.</p>
            </Field>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold">
            <input type="checkbox" checked={wessPayEnabled} onChange={(e) => setWessPayEnabled(e.target.checked)} />
            Enable WessPay deposits
          </label>
          <button type="button" disabled={wessPayBusy || !wessPayAdminPassword} onClick={async () => {
            setWessPayBusy(true);
            try {
              const result = await testWessPayConnectionFn({ data: { adminPassword: wessPayAdminPassword } });
              if (!result.ok) { toast.error(result.error); return; }
              toast.success("WessPay Merchant API key accepted.");
              setWessPayStatus(await getWessPayStatusFn());
            } catch (error) { toast.error(error instanceof Error ? error.message : "Connection test failed."); }
            finally { setWessPayBusy(false); }
          }} className="h-11 rounded-xl border border-brand px-4 text-sm font-semibold text-brand disabled:opacity-40">Test Connection</button>
          <button type="button" disabled={wessPayBusy || !wessPayAdminPassword || (!wessPayKey.trim() && !wessPayStatus?.configured)} onClick={async () => {
            setWessPayBusy(true);
            try {
              const result = await saveWessPayConfigFn({ data: {
                adminPassword: wessPayAdminPassword, enabled: wessPayEnabled, apiKey: wessPayKey.trim(),
                defaultNetwork: wessPayNetwork, defaultAsset: wessPayAsset, appOrigin: wessPayAppOrigin.trim() || window.location.origin,
                returnUrl: wessPayReturnUrl.trim() || undefined,
              }});
              if (!result.ok) { toast.error(result.error); return; }
              setWessPayKey("");
              const status = await getWessPayStatusFn();
              setWessPayStatus(status);
              setWessPayAppOrigin(status.appOrigin || wessPayAppOrigin);
              setWessPayReturnUrl(status.returnUrl || wessPayReturnUrl);
              toast.success("WessPay settings saved securely.");
            } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save WessPay settings."); }
            finally { setWessPayBusy(false); }
          }} className="h-11 rounded-xl bg-brand px-4 text-sm font-semibold text-surface disabled:opacity-40">Save WessPay</button>
        </div>
        <p className="mt-3 text-xs text-slate">Webhook: {wessPayStatus?.webhookConfigured ? "configured" : "generated when you save"} · Purpose-specific payments are stored server-side so normal deposits and task/withdrawal fees cannot be mixed.</p>
      </article>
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
          <h2 className="font-semibold">Deposit minimum</h2>
          <p className="mb-3 text-sm text-slate">Smallest amount a member can deposit through WessPay.</p>
          <AdminBrief example={"If the minimum is $" + (settings.minDepositCents / 100).toFixed(2) + ", deposits below that amount are blocked before a WessPay checkout is created."}>Controls the minimum WessPay deposit. The server uses this value as the authoritative rule.</AdminBrief>
          <div className="mt-3"><Field label="Minimum (USD)">
            <input
              className={inputClass}
              inputMode="decimal"
              min="0"
              value={(settings.minDepositCents / 100).toFixed(2)}
              onChange={(event) => update({ minDepositCents: Math.max(0, Math.round(Number(event.target.value || 0) * 100)) })}
            />
          </Field></div>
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
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-semibold">Daily Check-In Rewards</h2>
              <p className="mt-1 text-sm text-slate">Configure the exact reward schedule members see and claim. This is stored with the platform settings in Supabase.</p>
            </div>
            <input type="checkbox" className="mt-1 size-5 accent-brand" checked={settings.dailyCheckIn?.enabled ?? true} onChange={(event) => update({ dailyCheckIn: { ...(settings.dailyCheckIn ?? { enabled: true, days: [] }), enabled: event.target.checked } })} />
          </div>
          <AdminBrief example="Choose 7, 14 or 30 days, then edit each day's reward. You can also add any custom day number. The server uses this schedule when crediting a check-in.">The database schedule is the source of truth for daily check-in rewards.</AdminBrief>
          <div className="mt-3 flex flex-wrap gap-2">
            {[7, 14, 30].map((days) => (
              <button key={days} type="button" onClick={() => setCheckInPreset(days)} className="h-9 rounded-full border border-brand px-3 text-sm font-semibold text-brand">Set {days} days</button>
            ))}
            <div className="flex gap-2">
              <input className={inputClass + " w-28"} inputMode="numeric" placeholder="Custom day" value={customCheckInDay} onChange={(event) => setCustomCheckInDay(event.target.value)} />
              <button type="button" onClick={addCustomCheckInDay} className="h-11 rounded-xl bg-brand px-3 text-sm font-semibold text-surface">Add day</button>
            </div>
          </div>
          <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
            {(settings.dailyCheckIn?.days ?? []).map((item) => (
              <div key={item.day} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 rounded-2xl border border-line p-2.5">
                <span className="min-w-14 text-sm font-semibold">Day {item.day}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate">$</span>
                  <input className={inputClass} inputMode="decimal" value={(item.amountCents / 100).toFixed(2)} onChange={(event) => updateCheckInDay(item.day, Math.round(Number(event.target.value || 0) * 100))} />
                </div>
                <button type="button" onClick={() => removeCheckInDay(item.day)} className="h-10 rounded-xl border border-line px-3 text-xs font-semibold text-danger">Remove</button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate">Members can only claim the current eligible day. Missing a day resets the sequence to Day 1.</p>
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
