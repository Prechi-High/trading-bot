import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, Headphones, Shield, Wallet } from "lucide-react";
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
  const [dollars, setDollars] = useState("200");
  const [step, setStep] = useState<"form" | "confirm" | "detail">("form");
  const [last, setLast] = useState<number | null>(null);
  const cents = Math.round(Number(dollars || 0) * 100);
  const withdrawn = ledger.filter((entry) => entry.kind === "withdrawal");
  const totalOut = withdrawn.reduce((sum, entry) => sum + Math.abs(entry.amountCents), 0);
  const eligible = Boolean(cycle) && withdrawable >= MIN_WITHDRAW_CENTS;

  function submit() {
    const result = withdraw(cents);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLast(cents);
    setStep("detail");
    toast.success(`${money(cents)} left the simulated balance`);
  }

  if (step === "confirm") {
    return (
      <Shell>
        <button type="button" onClick={() => setStep("form")} className="text-sm font-semibold text-brand">← Back to Withdrawal</button>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Withdrawal Confirmation</h1>
        <p className="mt-1 text-sm text-slate">Review the amount. Nothing is sent to an address, and there is no fee.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
            <h2 className="text-3xl font-semibold">Confirm Your Withdrawal</h2>
            <p className="mt-3 text-sm text-white/80">This only removes play funds from the withdrawable balance.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Withdrawal Summary</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><dt>Withdrawal Amount</dt><dd className="font-semibold">{money(cents)}</dd></div>
              <div className="flex justify-between"><dt>Fee</dt><dd className="font-semibold">$0.00</dd></div>
              <div className="flex justify-between rounded-xl bg-brand-mist px-3 py-3"><dt>You’ll remove</dt><dd className="font-semibold text-brand">{money(cents)}</dd></div>
              <div className="flex justify-between"><dt>Network</dt><dd>Not used</dd></div>
              <div className="flex justify-between"><dt>Destination</dt><dd>None</dd></div>
            </dl>
            <div className="mt-4 rounded-2xl bg-brand-mist p-4 text-sm text-slate">
              There is no one-time fee, no wallet address, and the request cannot send money anywhere. You can cancel before you proceed.
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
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
        <Link to="/transactions" className="text-sm font-semibold text-brand">← Back to Transactions</Link>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Withdrawal Detail</h1>
        <p className="mt-1 text-sm text-slate">Recorded in this simulation. No payout is waiting on a network.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
            <h2 className="text-3xl font-semibold">Recorded</h2>
            <p className="mt-2 text-sm text-white/80">{money(last)} left the withdrawable balance.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <p className="text-sm text-slate">Amount</p>
            <p className="text-3xl font-semibold">{money(last)}</p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Fee</dt><dd>$0.00</dd></div>
              <div className="flex justify-between"><dt>Fee status</dt><dd>No fee</dd></div>
              <div className="flex justify-between"><dt>Network</dt><dd>Not used</dd></div>
              <div className="flex justify-between"><dt>Destination</dt><dd>None</dd></div>
            </dl>
          </article>
        </div>
        <ol className="mt-4 grid gap-3 sm:grid-cols-3">
          {["Requested", "Recorded", "Done"].map((item) => (
            <li key={item} className="rounded-2xl border border-line bg-surface p-4 text-sm font-semibold">{item}</li>
          ))}
        </ol>
      </Shell>
    );
  }

  return (
    <Shell>
      <Link to="/account" className="text-sm font-semibold text-brand">← Back to Account</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Withdrawal</h1>
      <p className="mt-1 text-sm text-slate">Moves play funds out of the withdrawable balance. Nothing is sent to a wallet, and there is no fee.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
            <h2 className="text-3xl font-semibold">Withdraw Your Earnings</h2>
            <p className="mt-2 max-w-sm text-sm text-white/80">This only updates the simulation. There is no destination address and no payment to release the balance.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Make a Withdrawal</h2>
            <p className="text-sm text-slate">Enter an amount and confirm. The full amount leaves the play balance.</p>
            <label className="mt-4 block text-sm font-semibold">
              Withdrawal Amount
              <input value={dollars} onChange={(event) => setDollars(event.target.value)} inputMode="decimal" className="mt-2 h-14 w-full rounded-2xl border border-line px-4 text-2xl font-semibold outline-none focus:border-brand" />
            </label>
            <p className="mt-2 text-sm text-slate">Available: <span className="font-semibold text-ink">{money(withdrawable)}</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button key={chip} type="button" onClick={() => setDollars(String(chip))} className={cn("h-10 rounded-xl border px-4 text-sm font-medium", dollars === String(chip) ? "border-brand text-brand" : "border-line")}>${chip}</button>
              ))}
              <button type="button" onClick={() => setDollars((withdrawable / 100).toFixed(2))} className="h-10 rounded-xl border border-line px-4 text-sm font-medium">Max</button>
            </div>
            <div className="mt-4 rounded-2xl bg-brand-mist p-4 text-sm">
              <p className="font-semibold">No network and no address</p>
              <p className="mt-1 text-slate">USDT, TRC20, and wallet addresses are not used. Confirming does not ask you to pay anyone.</p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-line p-4 text-sm">
              <p><span className="block text-slate">Fee</span><span className="font-semibold">$0.00</span></p>
              <p><span className="block text-slate">You’ll remove</span><span className="font-semibold text-success">{money(Number.isFinite(cents) ? cents : 0)}</span></p>
            </div>
            <button type="button" onClick={() => setStep("confirm")} disabled={!eligible || !Number.isFinite(cents) || cents <= 0} className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-xl bg-brand font-semibold text-surface disabled:opacity-40">
              Review {money(Number.isFinite(cents) ? cents : 0)}
            </button>
          </article>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <article className="rounded-3xl border border-line bg-surface p-4">
              <p className="flex items-center gap-2 text-xs text-slate"><Wallet className="size-4 text-success" /> Withdrawable Balance</p>
              <p className="mt-1 text-xl font-semibold">{money(withdrawable)}</p>
            </article>
            <article className="rounded-3xl border border-line bg-surface p-4">
              <p className="text-xs text-slate">Total Withdrawn</p>
              <p className="mt-1 text-xl font-semibold">{money(totalOut)}</p>
              <p className="text-xs text-slate">{withdrawn.length} recorded</p>
            </article>
          </div>
          <article className={cn("rounded-3xl border p-5", eligible ? "border-success" : "border-line")}>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Withdrawal Eligibility</h2>
              <span className={eligible ? "rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success" : "rounded-full bg-paper px-2 py-1 text-xs font-semibold text-slate"}>
                {eligible ? "Eligible" : "Not yet"}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate">{eligible ? "An active plan is running and the balance covers the minimum." : "Start a plan and keep at least the minimum in the withdrawable balance."}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <p className="rounded-2xl bg-brand-mist p-3">Minimum {money(MIN_WITHDRAW_CENTS)}</p>
              <p className="rounded-2xl bg-brand-mist p-3">{cycle ? "Active plan on" : "Active plan required"}</p>
            </div>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Latest withdrawal</h2>
            <p className="mt-2 text-sm text-slate">{last ? `${money(last)} was removed from the play balance just now.` : "None yet. A confirmed withdrawal shows up here and in Transactions."}</p>
          </article>
          <article className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Headphones className="size-4 text-brand" /> Need Assistance?</p>
              <p className="text-sm text-slate">No fee step and no verification payment.</p>
            </div>
            <Link to="/support" className="inline-flex h-10 items-center rounded-full border border-brand px-3 text-sm font-semibold text-brand">Contact Support →</Link>
          </article>
        </div>
      </div>
    </Shell>
  );
}
