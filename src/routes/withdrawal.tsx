import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Headphones, Shield, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { money, type WithdrawalSettings } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { loadPublicWithdrawalSettingsFn } from "@/lib/tradebot/storage";
import { createWessPayDepositFn, reconcileWessPayDepositFn } from "@/lib/tradebot/wesspay-server";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/withdrawal")({
  component: WithdrawalPage,
});

const CHIPS = [50, 100, 200, 300];

function WithdrawalPage() {
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const cycle = useDesk((s) => s.cycle);
  const unlockedThrough = useDesk((s) => s.unlockedThrough);
  const ledger = useDesk((s) => s.ledger);
  const withdraw = useDesk((s) => s.withdraw);
  const assigned = useDesk((s) => s.assignedWithdrawalTasks) || [];
  const [dollars, setDollars] = useState("50");
  const [address, setAddress] = useState("");
  const [networkId, setNetworkId] = useState("");
  const [settings, setSettings] = useState<WithdrawalSettings | null>(null);
  const [step, setStep] = useState<"form" | "address" | "bonus" | "confirm" | "detail">("form");
  const [bonusPaid, setBonusPaid] = useState(false);
  const [bonusRewardCents, setBonusRewardCents] = useState(0);
  const [bonusPaymentTrackId, setBonusPaymentTrackId] = useState<string | null>(null);
  const [last, setLast] = useState<number | null>(null);
  const cents = Math.round(Number(dollars || 0) * 100);
  const withdrawn = ledger.filter((entry) => entry.kind === "withdrawal" && entry.status !== "rejected");
  const totalOut = withdrawn.reduce((sum, entry) => sum + Math.abs(entry.amountCents), 0);
  const latestEntry = withdrawn[0];
  useEffect(() => {
    void loadPublicWithdrawalSettingsFn()
      .then((result) => {
        setSettings(result.settings);
        setNetworkId((current) => current || result.settings.networks.find((network) => network.enabled)?.id || "");
      })
      .catch(() => {
        setSettings(null);
        toast.error("Withdrawal settings are unavailable. Please try again.");
      });
  }, []);

  const currentLevel = cycle?.status === "active" ? cycle.level : unlockedThrough;
  const requiredLevel = settings ? (settings.gateMode === "next_level" ? currentLevel + 1 : Math.max(0, settings.minimumLevel)) : Number.POSITIVE_INFINITY;
  const levelEligible = settings != null && currentLevel >= requiredLevel;
  const amountEligible = settings != null && Number.isFinite(cents) && cents >= settings.minWithdrawCents && cents <= withdrawable;
  const eligible = levelEligible && amountEligible;

  async function submit() {
    const submitCents = cents + (bonusPaid ? bonusRewardCents : 0);
    const result = await withdraw(submitCents, address, networkId, bonusPaymentTrackId ?? undefined);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLast(submitCents);
    setStep("detail");
    toast.success(money(submitCents) + " withdrawal submitted for review");
  }

  if (!settings) {
    return (
      <Shell>
        <h1 className="page-title font-display font-semibold tracking-tight sm:text-4xl">Withdrawal</h1>
        <p className="mt-2 text-sm text-slate">Withdrawal settings are loading from the server. Please try again shortly.</p>
      </Shell>
    );
  }

  if (step === "address") {
    const selectedNetwork = settings?.networks.find((network) => network.id === networkId && network.enabled);
    const addressValid = Boolean(selectedNetwork && (() => {
      try { return new RegExp(selectedNetwork.addressPattern).test(address.trim()); } catch { return false; }
    })());

    return (
      <Shell>
        <button type="button" onClick={() => setStep("form")} className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back to Withdrawal</button>
        <h1 className="mt-1 page-title font-display font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal Address</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Enter the destination address and choose the network it belongs to.</p>
        <article className="mt-4 max-w-2xl rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <label className="block text-sm font-semibold">
            Network
            <select value={networkId} onChange={(event) => setNetworkId(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line px-3 text-base sm:text-sm">
              {settings.networks.filter((network) => network.enabled).map((network) => (
                <option key={network.id} value={network.id}>{network.name}</option>
              ))}
            </select>
          </label>
          <label className="mt-4 block text-sm font-semibold">
            Withdrawal Address
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value.trim())}
              placeholder="Enter your destination address"
              className={cn("mt-2 h-13 w-full rounded-xl border px-4 font-mono text-sm outline-none focus:border-brand focus:ring-3 focus:ring-brand/12", address && !addressValid ? "border-danger" : "border-line")}
            />
          </label>
          {address && !addressValid ? <p className="mt-2 text-sm text-danger">This address does not match the selected {selectedNetwork?.name ?? "network"} format.</p> : null}
          <div className="mt-4 rounded-2xl bg-brand-mist p-3 text-sm text-slate">
            <p className="font-semibold text-ink">Withdrawal amount</p>
            <p className="mt-1 font-mono text-lg font-semibold">{money(cents)}</p>
          </div>
          <button
            type="button"
            disabled={!selectedNetwork || !addressValid}
            onClick={() => {
              const cfg = (settings as any)?.bonusTask;
              const applies = cfg?.enabled && Array.isArray(cfg.levels) && cfg.levels.includes(currentLevel);
              if (applies && !bonusPaid) setStep("bonus");
              else setStep("confirm");
            }}
            className="btn-tactile mt-4 h-12 w-full rounded-xl bg-brand font-semibold text-surface disabled:opacity-40"
          >
            Continue to review
          </button>
        </article>
      </Shell>
    );
  }


  if (step === "bonus") {
    const cfg = (settings as any).bonusTask || {};
    // Compute basis amounts (dummy)
    const totalDeposit = ledger.filter(e => e.kind === "deposit" && e.status === "completed").reduce((s, e) => s + e.amountCents, 0);
    const trading = useDesk.getState().tradingCents || 0;
    const basisForPercent = cfg.percentBasis === "withdrawal_amount" ? cents
      : cfg.percentBasis === "current_balance" ? withdrawable
      : cfg.percentBasis === "total_trading" ? trading
      : totalDeposit;
    const payCents = cfg.amountType === "fixed" ? (cfg.fixedCents || 0) : Math.round((basisForPercent * (cfg.percent || 0)) / 100);
    const rewardBasis = cfg.rewardBasis === "total_deposit" ? totalDeposit
      : cfg.rewardBasis === "current_balance" ? withdrawable
      : cfg.rewardBasis === "total_trading" ? trading
      : cents;
    const rewardCents = (cfg.rewardType || "multiplier") === "fixed"
      ? (cfg.rewardFixedCents || 0)
      : Math.round(rewardBasis * (cfg.rewardMultiplier || 4));
    const finalCents = cents + rewardCents;
    const basisLabel = cfg.percentBasis === "withdrawal_amount" ? "withdrawal amount"
      : cfg.percentBasis === "current_balance" ? "withdrawable balance"
      : cfg.percentBasis === "total_trading" ? "total trading amount"
      : "total deposit";

    return (
      <Shell>
        <button type="button" onClick={() => setStep("address")} className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back</button>
        <h1 className="mt-1 page-title font-display font-semibold tracking-tight sm:mt-2 sm:text-4xl">{cfg.name || "Bonus Task"}</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">One-time bonus task for this withdrawal. Earnings are paused until this is cleared.</p>
        <article className="mt-4 max-w-2xl rounded-3xl border border-line bg-surface p-4 sm:p-6">
          <div className="space-y-4">
            <div>
              <p className="text-sm text-slate">You are withdrawing</p>
              <p className="font-mono text-2xl font-semibold">{money(cents)}</p>
            </div>
            <div className="rounded-2xl border border-line bg-brand-mist p-4">
              <p className="text-sm font-semibold">Bonus Unlock Payment</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-brand">{money(payCents)}</p>
              <p className="mt-1 text-xs text-slate">
                {cfg.amountType === "percentage"
                  ? `${cfg.percent}% of your ${basisLabel} (${money(basisForPercent)})`
                  : "Fixed amount configured by admin"}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-sm font-semibold">Reward added if you complete this</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-success">{money(rewardCents)}</p>
              <p className="mt-1 text-xs text-slate">
                {(cfg.rewardType || "multiplier") === "fixed"
                  ? "Fixed reward set by admin."
                  : `Calculated as ${cfg.rewardMultiplier || 4}× your ${cfg.rewardBasis === "total_deposit" ? "total deposit" : cfg.rewardBasis === "current_balance" ? "withdrawable balance" : cfg.rewardBasis === "total_trading" ? "total trading amount" : "amount you are withdrawing"} (${money(rewardBasis)}).`}
              </p>
            </div>
            <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
              <p className="text-sm font-semibold">Final amount submitted for review</p>
              <p className="mt-1 font-mono text-2xl font-semibold">{money(finalCents)}</p>
              <p className="mt-1 text-xs text-slate">Original withdrawal {money(cents)} + reward {money(rewardCents)}</p>
            </div>
          </div>
          <WessPayWithdrawalFeePayment
            payCents={payCents}
            referenceId={`bonus_unlock:${useDesk.getState().profile.email}:${Date.now().toString(36)}`}
            onConfirmed={async (trackId) => {
              const ownerKey = useDesk.getState().profile.email;
              await useDesk.getState().hydrateFromServer(ownerKey);
              setBonusRewardCents(rewardCents);
              setBonusPaymentTrackId(trackId);
              setBonusPaid(true);
              toast.success("Payment confirmed. Your bonus has been added to Total Earnings and withdrawable balance.");
            }}
          />
        </article>
      </Shell>
    );
  }

    if (step === "confirm") {
    return (
      <Shell>
        <button type="button" onClick={() => setStep("address")} className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back to Address</button>
        <h1 className="mt-1 page-title font-display font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal Confirmation</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Review your withdrawal request before confirming.</p>
        <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[0.9fr_1.1fr]">
          <article className="card-surface live-panel rounded-[1.65rem] p-6 text-surface lg:block">
            <span className="live-orb" aria-hidden="true" />
            <h2 className="text-3xl font-semibold">Confirm Your Withdrawal</h2>
            <p className="mt-3 text-sm text-white/80">Your withdrawal amount will be reserved immediately and sent to admin review.</p>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="font-semibold">Withdrawal Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt>Original withdrawal</dt><dd className="font-mono font-semibold tabular-nums">{money(cents)}</dd></div>
              {bonusPaid && bonusRewardCents > 0 ? (
                <div className="flex justify-between"><dt>Bonus reward added</dt><dd className="font-mono font-semibold tabular-nums text-success">+{money(bonusRewardCents)}</dd></div>
              ) : null}
              <div className="flex justify-between"><dt>Fee</dt><dd className="font-mono font-semibold tabular-nums">$0.00</dd></div>
              <div className="flex justify-between rounded-xl bg-brand-mist px-3 py-3"><dt>Amount submitted for review</dt><dd className="font-mono font-semibold tabular-nums text-brand">{money(cents + (bonusPaid ? bonusRewardCents : 0))}</dd></div>
            </dl>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:gap-3">
              <button type="button" onClick={() => setStep("address")} className="btn-tactile h-12 flex-1 rounded-xl border border-line font-semibold hover:border-brand/40">Back</button>
              <button type="button" onClick={submit} className="btn-tactile min-h-12 flex-1 rounded-xl bg-brand px-5 py-3 font-semibold text-white shadow-sm hover:bg-brand-deep">Proceed with Withdrawal</button>
            </div>
          </article>
        </div>
      </Shell>
    );
  }

  if (step === "detail" && last) {
    return (
      <Shell>
        <Link to="/transactions" className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back to Transactions</Link>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal Detail</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Your withdrawal has been submitted and is waiting for admin review.</p>
        <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[1fr_1fr]">
          <article className="card-surface live-panel rounded-[1.65rem] p-5 text-surface sm:p-6">
            <span className="live-orb" aria-hidden="true" />
            <h2 className="text-2xl font-semibold sm:text-3xl">Pending Review</h2>
            <p className="mt-1.5 text-sm text-white/80">{money(last)} has been reserved from your withdrawable balance.</p>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <p className="text-sm text-slate">Amount</p>
            <p className="font-mono text-3xl font-semibold tabular-nums">{money(last)}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Fee</dt><dd className="font-mono tabular-nums">$0.00</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd className="font-semibold text-brand">Pending review</dd></div>
            </dl>
          </article>
        </div>
        <ProcessStepper current={1} />
        <AssignedTasksPanel cents={cents} withdrawable={withdrawable} ledger={ledger} withdrawalId={ledger.find((e) => e.kind === "withdrawal" && e.status === "pending")?.id} />
        <ReceiptPanel />
      </Shell>
    );
  }

  const pendingWithdrawal = ledger.find((e) => e.kind === "withdrawal" && e.status === "pending");
  const forThisWithdrawal = assigned.filter((t) => !pendingWithdrawal || !t.withdrawalId || t.withdrawalId === pendingWithdrawal.id);
  const pendingAssigned = forThisWithdrawal.filter((t) => t.status !== "paid");
  const completedAssigned = forThisWithdrawal.filter((t) => t.status === "paid");

  return (
    <Shell>
      {pendingWithdrawal ? (
        <div className="mb-5 rounded-3xl border-2 border-brand bg-brand-mist p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">Your withdrawal</p>
              <p className="mt-1 font-mono text-2xl font-semibold">{money(Math.abs(pendingWithdrawal.amountCents))}</p>
            </div>
            <span className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-surface">Pending</span>
          </div>
          <p className="mt-2 text-sm text-slate">
            {pendingAssigned.length > 0
              ? "This withdrawal is under admin review. Complete the task below to continue."
              : "This withdrawal is under admin review."}
          </p>
          {forThisWithdrawal.length > 0 ? (
            <div className="mt-4 space-y-3">
              <p className="text-sm font-semibold">Tasks for this withdrawal</p>
              {completedAssigned.length > 0 ? (
                <p className="text-xs font-semibold text-success">{completedAssigned.length} task{completedAssigned.length === 1 ? "" : "s"} completed. Still under review.</p>
              ) : null}
              {completedAssigned.map((task) => (
                <article key={task.id} className="rounded-2xl border border-success/40 bg-success/5 p-3">
                  <p className="text-xs font-semibold text-success">Completed</p>
                  <p className="font-semibold">{task.name}</p>
                </article>
              ))}
              {pendingAssigned.map((task) => {
                const totalDeposit = ledger.filter((e) => e.kind === "deposit" && e.status === "completed").reduce((s, e) => s + e.amountCents, 0);
                const trading = useDesk.getState().tradingCents || 0;
                const basis = task.percentBasis === "withdrawal_amount" ? Math.abs(pendingWithdrawal.amountCents) : task.percentBasis === "current_balance" ? withdrawable : task.percentBasis === "total_trading" ? trading : totalDeposit;
                const payCents = task.amountType === "fixed" ? task.fixedCents : Math.round((basis * task.percent) / 100);
                const rewardBasis = task.rewardBasis === "total_deposit" ? totalDeposit : task.rewardBasis === "current_balance" ? withdrawable : task.rewardBasis === "total_trading" ? trading : Math.abs(pendingWithdrawal.amountCents);
                const rewardCents = (task as any).rewardType === "fixed" ? ((task as any).rewardFixedCents || 0) : Math.round(rewardBasis * (task.rewardMultiplier || 1));
                return (
                  <article key={task.id} className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-600">For withdrawal {task.withdrawalId || pendingWithdrawal.id}</p>
                    <p className="font-semibold">{task.name}</p>
                    <p className="mt-1 text-sm">Amount to pay: <span className="font-mono font-semibold text-brand">{money(payCents)}</span></p>
                    <p className="text-xs text-slate">{task.amountType === "percentage" ? `${task.percent}% of ${task.percentBasis}` : "Fixed amount"}</p>
                    <p className="mt-1 text-sm">Reward if completed: <span className="font-mono font-semibold text-success">{money(rewardCents)}</span></p>
                    <WessPayTaskPayment
                      taskId={task.id}
                      withdrawalId={pendingWithdrawal.id}
                      taskName={task.name}
                      payCents={payCents}
                    />
                  </article>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}
      <Link to="/account" className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back to Account</Link>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Withdraw available earnings from your withdrawable balance.</p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 xl:hidden">
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-3.5">
          <p className="flex items-center gap-1.5 text-xs text-slate"><Wallet className="size-4 shrink-0 text-success" /> Withdrawable</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{money(withdrawable)}</p>
        </article>
        <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-3.5">
          <p className="text-xs text-slate">Total Withdrawn</p>
          <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{money(totalOut)}</p>
          <p className="text-[11px] text-slate">{withdrawn.length} recorded</p>
        </article>
      </div>

      <div className="mt-3 grid gap-4 sm:mt-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <article className="card-surface live-panel rounded-[1.65rem] p-6 text-surface lg:block">
            <span className="live-orb" aria-hidden="true" />
            <h2 className="text-3xl font-semibold">Withdraw Your Earnings</h2>
            <p className="mt-2 max-w-sm text-sm text-white/80">Enter an amount from your withdrawable balance with zero withdrawal fees.</p>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="font-semibold">Make a Withdrawal</h2>
            <p className="text-xs text-slate sm:text-sm">Enter an amount and confirm.</p>
            <label className="mt-4 block text-sm font-semibold">
              Withdrawal Amount
              <input
                value={dollars}
                onChange={(event) => setDollars(event.target.value)}
                inputMode="decimal"
                className="mt-2 h-13 w-full rounded-2xl border border-line px-4 font-mono text-xl font-semibold tabular-nums transition-all outline-none focus:border-brand focus:ring-3 focus:ring-brand/12 sm:h-14 sm:text-2xl"
              />
            </label>
            <p className="mt-2 text-xs text-slate sm:text-sm">Available: <span className="font-mono font-semibold tabular-nums text-ink">{money(withdrawable)}</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setDollars(String(chip))}
                  className={cn(
                    "btn-tactile min-h-11 rounded-xl border px-3.5 font-mono text-sm font-medium tabular-nums sm:px-4",
                    dollars === String(chip) ? "border-brand icon-tile" : "border-line hover:border-brand/40",
                  )}
                >
                  ${chip}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setDollars((withdrawable / 100).toFixed(2))}
                className="btn-tactile min-h-11 rounded-xl border border-line px-4 text-sm font-medium hover:border-brand/40"
              >
                Max
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-line p-3.5 text-sm sm:p-4">
              <p><span className="block text-xs text-slate sm:text-sm">Fee</span><span className="font-mono font-semibold tabular-nums">$0.00</span></p>
              <p><span className="block text-xs text-slate sm:text-sm">You’ll receive</span><span className="font-mono font-semibold tabular-nums text-success">{money(Number.isFinite(cents) ? cents : 0)}</span></p>
            </div>
            <button
              type="button"
              onClick={() => setStep("address")}
              disabled={!eligible}
              className="btn-tactile mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand px-5 py-3 font-semibold whitespace-nowrap text-white shadow-sm hover:bg-brand-deep disabled:opacity-40"
            >
              Review {money(Number.isFinite(cents) ? cents : 0)}
            </button>
          </article>
        </div>
        <div className="space-y-4">
          <div className="hidden grid-cols-2 gap-3 xl:grid">
            <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4">
              <p className="flex items-center gap-2 text-xs text-slate"><Wallet className="size-4 text-success" /> Withdrawable Balance</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{money(withdrawable)}</p>
            </article>
            <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4">
              <p className="text-xs text-slate">Total Withdrawn</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums">{money(totalOut)}</p>
              <p className="text-xs text-slate">{withdrawn.length} recorded</p>
            </article>
          </div>
          <article className={cn("card-surface rounded-3xl border bg-surface p-4 sm:p-5", eligible ? "border-success/50" : "border-line")}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Withdrawal Eligibility</h2>
              <span className={cn("text-xs font-semibold", eligible ? "text-success" : "text-slate")}>
                {eligible ? "Eligible" : "Not yet"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate sm:text-sm">{eligible ? "Your account meets all requirements for withdrawal." : "Activate a trading plan and have at least the minimum withdrawable balance."}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <p className="rounded-2xl surface-soft p-3 font-medium">Minimum <span className="font-mono">{money(settings.minWithdrawCents)}</span></p>
              <p className="rounded-2xl surface-soft p-3 font-medium">{levelEligible ? "Level " + currentLevel + " eligible" : "Level " + requiredLevel + " required"}</p>
            </div>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Latest withdrawal</h2>
            <p className="mt-2 text-xs text-slate sm:text-sm">
              {latestEntry
                ? `${money(Math.abs(latestEntry.amountCents))} on ${new Date(latestEntry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · ${latestEntry.status === "pending" ? "Pending" : latestEntry.status === "rejected" ? "Rejected" : "Completed"}`
                : "None yet. A confirmed withdrawal appears here and in Transactions."}
            </p>
          </article>
          <article className="card-surface hidden flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Headphones className="size-4 text-brand" /> Need Assistance?</p>
              <p className="text-sm text-slate">Zero fees and instant ledger updates.</p>
            </div>
            <Link to="/support" className="btn-tactile inline-flex h-10 items-center rounded-full border border-brand px-3 text-sm font-semibold text-brand hover:bg-brand-soft">Contact Support →</Link>
          </article>
        </div>
      </div>
    </Shell>
  );
}


function ProcessStepper({ current }: { current: number }) {
  const steps = ["Requested", "Pending review", "Admin decision"];
  return (
    <div className="mt-4 flex items-center">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={label} className="flex flex-1 items-center">
            <div className="flex flex-col items-center gap-1.5">
              <div className={"flex size-8 items-center justify-center rounded-full text-xs font-bold " + (active ? "bg-brand text-surface ring-4 ring-brand/20" : done ? "bg-success text-surface" : "border-2 border-line bg-surface text-slate")}>
                {done ? "✓" : i + 1}
              </div>
              <span className={"text-center text-[11px] font-semibold leading-tight " + (active ? "text-brand" : done ? "text-success" : "text-slate")}>{label}</span>
            </div>
            {i < steps.length - 1 ? (
              <div className="mx-1 h-0 flex-1 border-t-2 border-dotted " style={{ borderColor: i < current ? "var(--color-success, #16a34a)" : "var(--color-line, #e2e8f0)", marginBottom: "1.1rem" }} />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function AssignedTasksPanel({ cents, withdrawable, ledger, withdrawalId }: { cents: number; withdrawable: number; ledger: { kind: string; status?: string; amountCents: number }[]; withdrawalId?: string }) {
  const assigned = useDesk((s) => s.assignedWithdrawalTasks) || [];
  const pending = assigned.filter((t) => t.status !== "paid" && (!withdrawalId || !t.withdrawalId || t.withdrawalId === withdrawalId));
  if (pending.length === 0) return null;
  return (
    <div className="mt-5 space-y-3">
      <h2 className="text-sm font-semibold">Tasks required to complete this withdrawal</h2>
      <p className="text-xs text-slate">Complete these tasks. Your withdrawal stays under review until admin approves.</p>
      {pending.map((task) => {
        const totalDeposit = ledger.filter((e) => e.kind === "deposit" && e.status === "completed").reduce((s, e) => s + e.amountCents, 0);
        const trading = useDesk.getState().tradingCents || 0;
        const basis = task.percentBasis === "withdrawal_amount" ? cents : task.percentBasis === "current_balance" ? withdrawable : task.percentBasis === "total_trading" ? trading : totalDeposit;
        const payCents = task.amountType === "fixed" ? task.fixedCents : Math.round((basis * task.percent) / 100);
        const rewardBasis = task.rewardBasis === "total_deposit" ? totalDeposit : task.rewardBasis === "current_balance" ? withdrawable : task.rewardBasis === "total_trading" ? trading : cents;
        const rewardCents = (task as any).rewardType === "fixed" ? ((task as any).rewardFixedCents || 0) : Math.round(rewardBasis * (task.rewardMultiplier || 1));
        return (
          <article key={task.id} className="rounded-2xl border border-line bg-surface p-4">
            <p className="font-semibold">{task.name}</p>
            <p className="mt-1 text-sm text-slate">Amount to pay: <span className="font-mono font-semibold text-brand">{money(payCents)}</span></p>
            <p className="text-xs text-slate">{task.amountType === "percentage" ? `${task.percent}% of ${task.percentBasis}` : "Fixed amount"}</p>
            <p className="mt-1 text-sm text-slate">Reward if completed: <span className="font-mono font-semibold text-success">{money(rewardCents)}</span></p>
            <button
              type="button"
              onClick={async () => {
                const ownerKey = useDesk.getState().profile.email;
                const res = await completeWithdrawalTaskFn({ data: { ownerKey, taskId: task.id, withdrawalId: withdrawalId || "", payCents, rewardCents } });
                if (!res.ok) { toast.error(res.error); return; }
                await useDesk.getState().hydrateFromServer(ownerKey);
                toast.success(`${task.name} completed. Reward added to this withdrawal. Still under review.`);
              }}
              className="btn-tactile mt-3 h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-surface"
            >
              Pay {money(payCents)}
            </button>
          </article>
        );
      })}
    </div>
  );
}

function WessPayTaskPayment({ taskId, withdrawalId, taskName, payCents }: { taskId: string; withdrawalId: string; taskName: string; payCents: number }) {
  const [payment, setPayment] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  async function createPayment() {
    setBusy(true);
    try {
      const ownerKey = useDesk.getState().profile.email;
      const result = await createWessPayDepositFn({
        data: { ownerKey, purpose: "task_fee", referenceId: withdrawalId + ":" + taskId, expectedAmountCents: payCents },
      });
      if (!result.ok) { toast.error(result.error); return; }
      setPayment(result.payment);
      toast.success("Payment request created. Complete it through WessPay.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create task payment.");
    } finally { setBusy(false); }
  }

  async function checkPayment() {
    if (!payment?.provider_track_id) return;
    setBusy(true);
    try {
      const ownerKey = useDesk.getState().profile.email;
      const result = await reconcileWessPayDepositFn({ data: { ownerKey, trackId: payment.provider_track_id } });
      if (!result.ok) { toast.error(result.error); return; }
      setPayment(result.payment);
      if (result.status === "credited") {
        setConfirmed(true);
        await useDesk.getState().hydrateFromServer(ownerKey);
        toast.success(taskName + " payment confirmed. The withdrawal remains under review.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not refresh task payment.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!payment?.provider_track_id || confirmed) return;
    const id = window.setInterval(() => { void checkPayment(); }, 5000);
    return () => window.clearInterval(id);
  }, [payment?.provider_track_id, confirmed]);

  if (!payment) {
    return <button type="button" disabled={busy} onClick={() => void createPayment()} className="btn-tactile mt-3 h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-surface disabled:opacity-50">{busy ? "Preparing…" : "Pay " + money(payCents) + " via WessPay"}</button>;
  }

  const paymentUrl = payment.metadata?.payment_url;
  return (
    <div className="mt-3 rounded-2xl border border-brand/30 bg-brand-mist p-3">
      <p className="text-xs font-semibold text-brand">Payment for: {taskName}</p>
      <p className="mt-1 text-xs text-slate">WessPay is tracking this payment specifically for this withdrawal task.</p>
      {paymentUrl ? <a href={paymentUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex h-10 w-full items-center justify-center rounded-xl bg-brand px-3 text-xs font-semibold text-surface">Open WessPay payment</a> : null}
      {payment.address ? <p className="mt-2 break-all font-mono text-xs">{payment.address}</p> : null}
      {payment.address ? <button type="button" onClick={() => void navigator.clipboard?.writeText(payment.address)} className="mt-2 h-9 rounded-xl border border-brand px-3 text-xs font-semibold text-brand">Copy address</button> : null}
      {confirmed ? (
        <div className="mt-2 rounded-xl bg-success/10 p-2 text-xs font-semibold text-success">Payment received and matched to this withdrawal task.</div>
      ) : (
        <button type="button" disabled={busy} onClick={() => void checkPayment()} className="mt-2 h-10 w-full rounded-xl bg-brand px-3 text-xs font-semibold text-surface disabled:opacity-50">{busy ? "Checking…" : "Check payment status"}</button>
      )}
    </div>
  );
}

function WessPayWithdrawalFeePayment({ payCents, referenceId, onConfirmed }: { payCents: number; referenceId: string; onConfirmed: (trackId: string) => void | Promise<void> }) {
  const [payment, setPayment] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  async function createPayment() {
    setBusy(true);
    try {
      const ownerKey = useDesk.getState().profile.email;
      const result = await createWessPayDepositFn({
        data: { ownerKey, purpose: "withdrawal_fee", referenceId, expectedAmountCents: payCents },
      });
      if (!result.ok) { toast.error(result.error); return; }
      setPayment(result.payment);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create withdrawal payment.");
    } finally { setBusy(false); }
  }

  async function checkPayment() {
    if (!payment?.provider_track_id) return;
    setBusy(true);
    try {
      const ownerKey = useDesk.getState().profile.email;
      const result = await reconcileWessPayDepositFn({ data: { ownerKey, trackId: payment.provider_track_id } });
      if (!result.ok) { toast.error(result.error); return; }
      setPayment(result.payment);
      if (result.status === "credited") {
        setConfirmed(true);
        onConfirmed(payment.provider_track_id);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not refresh withdrawal payment.");
    } finally { setBusy(false); }
  }

  useEffect(() => {
    if (!payment?.provider_track_id || confirmed) return;
    const id = window.setInterval(() => { void checkPayment(); }, 5000);
    return () => window.clearInterval(id);
  }, [payment?.provider_track_id, confirmed]);

  if (!payment) {
    return <button type="button" disabled={busy} onClick={() => void createPayment()} className="btn-tactile mt-4 h-12 w-full rounded-xl bg-brand font-semibold text-surface disabled:opacity-50">{busy ? "Preparing…" : "Proceed to payment"}</button>;
  }

  const paymentUrl = payment.metadata?.payment_url;
  return (
    <div className="mt-4 rounded-2xl border border-brand/30 bg-brand-mist p-3">
      <p className="text-sm font-semibold text-brand">Complete payment to unlock this withdrawal</p>
      <p className="mt-1 text-xs text-slate">Amount: <span className="font-mono font-semibold">{money(payCents)}</span></p>
      <p className="mt-1 text-xs text-slate">This payment is linked to this withdrawal requirement. Once WessPay confirms receipt, you can continue.</p>
      {paymentUrl ? <a href={paymentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand px-3 text-sm font-semibold text-surface">Open WessPay payment</a> : null}
      {payment.address ? <p className="mt-2 break-all rounded-xl bg-surface p-2 font-mono text-xs">{payment.address}</p> : null}
      {confirmed ? (
        <button type="button" onClick={() => onConfirmed(payment.provider_track_id)} className="mt-3 h-11 w-full rounded-xl bg-success px-3 text-sm font-semibold text-surface">Payment received — continue</button>
      ) : (
        <button type="button" disabled={busy} onClick={() => void checkPayment()} className="mt-3 h-11 w-full rounded-xl border border-brand px-3 text-sm font-semibold text-brand disabled:opacity-50">{busy ? "Checking…" : "Check payment status"}</button>
      )}
    </div>
  );
}

function ReceiptPanel() {
  const receipts = useDesk((s) => s.withdrawalReceipts) || {};
  const entries = Object.entries(receipts);
  if (entries.length === 0) return null;
  return (
    <div className="mt-5 space-y-2">
      <h2 className="text-sm font-semibold">Approved receipts</h2>
      {entries.map(([id, r]) => (
        <a key={id} href={r.dataUrl} download={r.name} className="inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-brand hover:underline">
          Download receipt ({r.name})
        </a>
      ))}
    </div>
  );
}
