import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Headphones, Shield, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { MIN_WITHDRAW_CENTS, money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/withdrawal")({
  component: WithdrawalPage,
});

const CHIPS = [50, 100, 200, 300];

function WithdrawalPage() {
  const withdrawable = useDesk((s) => s.withdrawableCents);
  const cycle = useDesk((s) => s.cycle);
  const ledger = useDesk((s) => s.ledger);
  const withdraw = useDesk((s) => s.withdraw);
  const [dollars, setDollars] = useState("50");
  const [step, setStep] = useState<"form" | "confirm" | "detail">("form");
  const [last, setLast] = useState<number | null>(null);
  const cents = Math.round(Number(dollars || 0) * 100);
  const withdrawn = ledger.filter((entry) => entry.kind === "withdrawal" && entry.status !== "rejected");
  const totalOut = withdrawn.reduce((sum, entry) => sum + Math.abs(entry.amountCents), 0);
  const latestEntry = withdrawn[0];
  const eligible = Boolean(cycle) && withdrawable >= MIN_WITHDRAW_CENTS;

  function submit() {
    const result = withdraw(cents);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLast(cents);
    setStep("detail");
    toast.success(`${money(cents)} withdrawn from your balance`);
  }

  if (step === "confirm") {
    return (
      <Shell>
        <button type="button" onClick={() => setStep("form")} className="inline-flex items-center py-1 text-sm font-semibold text-brand">← Back to Withdrawal</button>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal Confirmation</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Review your withdrawal request before confirming.</p>
        <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[0.9fr_1.1fr]">
          <article className="hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface lg:block">
            <h2 className="text-3xl font-semibold">Confirm Your Withdrawal</h2>
            <p className="mt-3 text-sm text-white/80">Your withdrawable balance will be updated immediately upon confirmation.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="font-semibold">Withdrawal Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt>Withdrawal Amount</dt><dd className="font-semibold tabular-nums">{money(cents)}</dd></div>
              <div className="flex justify-between"><dt>Fee</dt><dd className="font-semibold tabular-nums">$0.00</dd></div>
              <div className="flex justify-between rounded-xl bg-brand-mist px-3 py-3"><dt>Net Amount</dt><dd className="font-semibold tabular-nums text-brand">{money(cents)}</dd></div>
            </dl>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:gap-3">
              <button type="button" onClick={() => setStep("form")} className="h-12 flex-1 rounded-xl border border-line font-semibold">Cancel</button>
              <button type="button" onClick={submit} className="h-12 flex-1 rounded-xl bg-brand font-semibold text-surface">Proceed with Withdrawal</button>
            </div>
          </article>
        </div>
      </Shell>
    );
  }

  if (step === "detail" && last) {
    return (
      <Shell>
        <Link to="/transactions" className="inline-flex items-center py-1 text-sm font-semibold text-brand">← Back to Transactions</Link>
        <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal Detail</h1>
        <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Your withdrawal has been recorded in your ledger.</p>
        <div className="mt-4 grid gap-4 sm:mt-5 lg:grid-cols-[1fr_1fr]">
          <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-5 text-surface sm:p-6">
            <h2 className="text-2xl font-semibold sm:text-3xl">Recorded</h2>
            <p className="mt-1.5 text-sm text-white/80">{money(last)} deducted from your withdrawable balance.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <p className="text-sm text-slate">Amount</p>
            <p className="text-3xl font-semibold tabular-nums">{money(last)}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Fee</dt><dd className="tabular-nums">$0.00</dd></div>
              <div className="flex justify-between"><dt>Status</dt><dd className="font-semibold text-success">Completed</dd></div>
            </dl>
          </article>
        </div>
        <ol className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {["Requested", "Recorded", "Done"].map((item) => (
            <li key={item} className="rounded-2xl border border-line bg-surface p-3 text-center text-xs font-semibold sm:p-4 sm:text-left sm:text-sm">{item}</li>
          ))}
        </ol>
      </Shell>
    );
  }

  return (
    <Shell>
      <Link to="/account" className="inline-flex items-center py-1 text-sm font-semibold text-brand">← Back to Account</Link>
      <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:mt-2 sm:text-4xl">Withdrawal</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Withdraw available earnings from your withdrawable balance.</p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 xl:hidden">
        <article className="rounded-3xl border border-line bg-surface p-3.5">
          <p className="flex items-center gap-1.5 text-xs text-slate"><Wallet className="size-4 shrink-0 text-success" /> Withdrawable</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{money(withdrawable)}</p>
        </article>
        <article className="rounded-3xl border border-line bg-surface p-3.5">
          <p className="text-xs text-slate">Total Withdrawn</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">{money(totalOut)}</p>
          <p className="text-[11px] text-slate">{withdrawn.length} recorded</p>
        </article>
      </div>

      <div className="mt-3 grid gap-4 sm:mt-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <article className="hidden rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface lg:block">
            <h2 className="text-3xl font-semibold">Withdraw Your Earnings</h2>
            <p className="mt-2 max-w-sm text-sm text-white/80">Enter an amount from your withdrawable balance with zero withdrawal fees.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="font-semibold">Make a Withdrawal</h2>
            <p className="text-xs text-slate sm:text-sm">Enter an amount and confirm.</p>
            <label className="mt-4 block text-sm font-semibold">
              Withdrawal Amount
              <input value={dollars} onChange={(event) => setDollars(event.target.value)} inputMode="decimal" className="mt-2 h-13 w-full rounded-2xl border border-line px-4 text-xl font-semibold tabular-nums outline-none focus:border-brand sm:h-14 sm:text-2xl" />
            </label>
            <p className="mt-2 text-xs text-slate sm:text-sm">Available: <span className="font-semibold tabular-nums text-ink">{money(withdrawable)}</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button key={chip} type="button" onClick={() => setDollars(String(chip))} className={cn("min-h-11 rounded-xl border px-3.5 text-sm font-medium tabular-nums sm:px-4", dollars === String(chip) ? "border-brand bg-brand-soft text-brand" : "border-line")}>${chip}</button>
              ))}
              <button type="button" onClick={() => setDollars((withdrawable / 100).toFixed(2))} className="min-h-11 rounded-xl border border-line px-4 text-sm font-medium">Max</button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-line p-3.5 text-sm sm:p-4">
              <p><span className="block text-xs text-slate sm:text-sm">Fee</span><span className="font-semibold tabular-nums">$0.00</span></p>
              <p><span className="block text-xs text-slate sm:text-sm">You’ll receive</span><span className="font-semibold tabular-nums text-success">{money(Number.isFinite(cents) ? cents : 0)}</span></p>
            </div>
            <button type="button" onClick={() => setStep("confirm")} disabled={!eligible || !Number.isFinite(cents) || cents < MIN_WITHDRAW_CENTS || cents > withdrawable} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand font-semibold whitespace-nowrap text-surface disabled:opacity-40">
              Review {money(Number.isFinite(cents) ? cents : 0)}
            </button>
          </article>
        </div>
        <div className="space-y-4">
          <div className="hidden grid-cols-2 gap-3 xl:grid">
            <article className="rounded-3xl border border-line bg-surface p-4">
              <p className="flex items-center gap-2 text-xs text-slate"><Wallet className="size-4 text-success" /> Withdrawable Balance</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{money(withdrawable)}</p>
            </article>
            <article className="rounded-3xl border border-line bg-surface p-4">
              <p className="text-xs text-slate">Total Withdrawn</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{money(totalOut)}</p>
              <p className="text-xs text-slate">{withdrawn.length} recorded</p>
            </article>
          </div>
          <article className={cn("rounded-3xl border bg-surface p-4 sm:p-5", eligible ? "border-success" : "border-line")}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Withdrawal Eligibility</h2>
              <span className={eligible ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success" : "rounded-full bg-paper px-2 py-1 text-xs font-semibold text-slate"}>
                {eligible ? "Eligible" : "Not yet"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate sm:text-sm">{eligible ? "Your account meets all requirements for withdrawal." : "Activate a trading plan and have at least the minimum withdrawable balance."}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:text-sm">
              <p className="rounded-2xl bg-brand-mist p-3">Minimum {money(MIN_WITHDRAW_CENTS)}</p>
              <p className="rounded-2xl bg-brand-mist p-3">{cycle ? "Trading plan active" : "Active plan required"}</p>
            </div>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Latest withdrawal</h2>
            <p className="mt-2 text-xs text-slate sm:text-sm">
              {latestEntry
                ? `${money(Math.abs(latestEntry.amountCents))} on ${new Date(latestEntry.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                : "None yet. A confirmed withdrawal appears here and in Transactions."}
            </p>
          </article>
          <article className="hidden flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Headphones className="size-4 text-brand" /> Need Assistance?</p>
              <p className="text-sm text-slate">Zero fees and instant ledger updates.</p>
            </div>
            <Link to="/support" className="inline-flex h-10 items-center rounded-full border border-brand px-3 text-sm font-semibold text-brand">Contact Support →</Link>
          </article>
        </div>
      </div>
    </Shell>
  );
}
