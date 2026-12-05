import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Clock, Headphones, Layers, Shield, Wallet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/deposit")({
  component: DepositPage,
});

const METHODS = ["Direct Deposit", "Bank Transfer", "Wallet Top-up"] as const;
const CHIPS = [50, 100, 250, 500];

function DepositPage() {
  const trading = useDesk((s) => s.tradingCents);
  const ledger = useDesk((s) => s.ledger);
  const addFunds = useDesk((s) => s.addFunds);
  const [method, setMethod] = useState<(typeof METHODS)[number]>("Direct Deposit");
  const [dollars, setDollars] = useState("100");
  const [done, setDone] = useState(false);
  const deposited = ledger.filter((entry) => entry.kind === "deposit" && entry.status !== "rejected");
  const total = deposited.reduce((sum, entry) => sum + entry.amountCents, 0);

  async function submit() {
    const cents = Math.round(Number(dollars || 0) * 100);
    const result = await addFunds(cents, method);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setDone(true);
    toast.success(`${money(cents)} added to your trading balance`);
  }

  return (
    <Shell>
      <Link to="/account" className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">← Back to Account</Link>
      <h1 className="mt-1 page-title font-display font-semibold tracking-tight sm:mt-2 sm:text-4xl">Deposit</h1>
      <p className="mt-0.5 text-xs text-slate sm:mt-1 sm:text-sm">Fund your trading balance to activate a plan.</p>

      <div className="mt-3 grid grid-cols-2 gap-2.5 xl:hidden">
        <Stat icon={Wallet} label="Trading Balance" value={money(trading)} note="Current balance" />
        <Stat icon={Layers} label="Total Deposits" value={money(total)} note={`${deposited.length} recorded`} />
      </div>

      <div className="mt-3 grid gap-4 sm:mt-5 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <article className="card-surface live-panel rounded-[1.65rem] p-6 text-surface lg:block">
            <span className="live-orb" aria-hidden="true" />
            <h2 className="text-3xl font-semibold">Add Funds Securely</h2>
            <p className="mt-2 max-w-sm text-sm text-white/80">Enter an amount to credit your trading balance and unlock higher trading plans.</p>
          </article>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Layers className="size-4 text-brand" /> Deposit Details</h2>
            <p className="text-xs text-slate sm:text-sm">Choose a deposit method and enter the amount.</p>
            <p className="mt-4 text-sm font-semibold">Method</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {METHODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMethod(item)}
                  className={cn(
                    "btn-tactile min-h-11 rounded-2xl border px-2 py-2.5 text-xs font-medium sm:text-sm",
                    method === item ? "border-brand icon-tile" : "border-line hover:border-brand/40",
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-2xl surface-soft p-3.5 sm:mt-4 sm:p-4">
              <p className="text-xs text-slate">Selected Method</p>
              <p className="text-sm font-semibold sm:text-base">{method}</p>
              <p className="text-xs text-success sm:text-sm">Instant balance update · Recorded to ledger</p>
            </div>
            <label className="mt-4 block text-sm font-semibold">
              Amount
              <input
                value={dollars}
                onChange={(event) => setDollars(event.target.value)}
                inputMode="decimal"
                className="mt-2 h-13 w-full rounded-2xl border border-line px-4 font-mono text-xl font-semibold tabular-nums transition-all outline-none focus:border-brand focus:ring-3 focus:ring-brand/12 sm:h-14 sm:text-2xl"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setDollars(String(chip))}
                  className={cn(
                    "btn-tactile min-h-11 rounded-xl border px-4 font-mono text-sm font-medium tabular-nums",
                    dollars === String(chip) ? "border-brand icon-tile" : "border-line hover:border-brand/40",
                  )}
                >
                  ${chip}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p><span className="block text-xs text-slate sm:text-sm">Minimum</span><span className="font-mono font-semibold tabular-nums">$10.00</span></p>
              <p><span className="block text-xs text-slate sm:text-sm">Credit time</span><span className="font-semibold">Immediate</span></p>
            </div>
            <button
              type="button"
              onClick={submit}
              className="btn-tactile mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold whitespace-nowrap text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20"
            >
              <Check className="size-4" /> Confirm Deposit
            </button>
          </article>
        </div>
        <div className="space-y-4">
          <div className="hidden grid-cols-2 gap-3 xl:grid">
            <Stat icon={Wallet} label="Trading Balance" value={money(trading)} note="Current balance" />
            <Stat icon={Layers} label="Total Deposits" value={money(total)} note={`${deposited.length} recorded`} />
          </div>
          <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Deposit Status</h2>
              <span className={cn("text-xs font-semibold", done ? "text-success" : "text-brand")}>{done ? "Credited" : "Ready"}</span>
            </div>
            <p className="mt-3 text-lg font-semibold sm:text-xl">{done ? "Balance updated" : "Ready to add funds"}</p>
            <p className="mt-1 text-xs text-slate sm:text-sm">Your trading balance and transaction ledger update immediately when you confirm.</p>
            <ol className="mt-4 grid grid-cols-4 text-center text-xs text-slate">
              {["Choose", "Confirm", "Credited", "Done"].map((step, index) => (
                <li key={step} className={index === 0 || done ? "font-semibold text-brand" : ""}>{step}</li>
              ))}
            </ol>
          </article>
          <article className="card-surface hidden rounded-3xl border border-line bg-surface p-5 sm:block">
            <h2 className="font-semibold">How deposits work</h2>
            <ol className="mt-3 space-y-2 text-sm text-slate">
              {["Select a funding method.", "Enter an amount of at least $10.00.", "Confirm to credit your trading balance.", "Activate an Auto Trade plan from your balance.", "Track every deposit in Transactions."].map((step, index) => (
                <li key={step}><span className="mr-2 font-mono font-semibold text-brand">{index + 1}.</span>{step}</li>
              ))}
            </ol>
          </article>
          <article className="card-surface hidden flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5 sm:flex">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Instant Desk Credit</p>
              <p className="text-sm text-slate">Saved directly to your account.</p>
            </div>
            <Link to="/support" className="btn-tactile inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand hover:bg-brand-soft">
              <Headphones className="size-4" /> Get Support →
            </Link>
          </article>
        </div>
      </div>
    </Shell>
  );
}

function Stat({ icon: Icon, label, value, note }: { icon: typeof Wallet; label: string; value: string; note: string }) {
  return (
    <article className="card-surface surface-panel rounded-3xl border border-line bg-surface p-3.5 sm:p-4">
      <p className="flex items-center gap-1.5 text-xs text-slate"><Icon className="size-4 shrink-0 text-brand" /> <span className="truncate">{label}</span></p>
      <p className="mt-1 font-mono text-lg font-semibold tabular-nums sm:text-xl">{value}</p>
      <p className="text-xs text-slate">{note}</p>
    </article>
  );
}
