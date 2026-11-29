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

const METHODS = ["Play balance", "Bonus credit", "Manual top-up"] as const;
const CHIPS = [50, 100, 250, 500];

function DepositPage() {
  const trading = useDesk((s) => s.tradingCents);
  const ledger = useDesk((s) => s.ledger);
  const addFunds = useDesk((s) => s.addFunds);
  const [method, setMethod] = useState<(typeof METHODS)[number]>("Play balance");
  const [dollars, setDollars] = useState("100");
  const [done, setDone] = useState(false);
  const deposited = ledger.filter((entry) => entry.kind === "deposit");
  const total = deposited.reduce((sum, entry) => sum + entry.amountCents, 0);

  function submit() {
    const cents = Math.round(Number(dollars || 0) * 100);
    const result = addFunds(cents);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setDone(true);
    toast.success(`${money(cents)} added to the trading balance`);
  }

  return (
    <Shell>
      <Link to="/account" className="text-sm font-semibold text-brand">← Back to Account</Link>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight">Deposit</h1>
      <p className="mt-1 text-sm text-slate">Fund your trading balance to activate a plan. This adds play funds only.</p>

      <div className="mt-5 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          <article className="rounded-3xl bg-gradient-to-br from-[#6d5efc] to-[#3b27c8] p-6 text-surface">
            <h2 className="text-3xl font-semibold">Add Funds Securely</h2>
            <p className="mt-2 max-w-sm text-sm text-white/80">Nothing is charged. Pick an amount and it is credited to the simulated trading balance.</p>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Layers className="size-4 text-brand" /> Deposit Details</h2>
            <p className="text-sm text-slate">Choose how this preview should label the top-up, then add play funds.</p>
            <p className="mt-4 text-sm font-semibold">Label</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {METHODS.map((item) => (
                <button key={item} type="button" onClick={() => setMethod(item)} className={cn("rounded-2xl border px-2 py-3 text-sm font-medium", method === item ? "border-brand bg-brand-soft text-brand" : "border-line")}>
                  {item}
                </button>
              ))}
            </div>
            <div className="mt-4 rounded-2xl bg-brand-mist p-4">
              <p className="text-xs text-slate">Selected</p>
              <p className="font-semibold">{method}</p>
              <p className="text-sm text-success">No wallet address · No QR code</p>
            </div>
            <label className="mt-4 block text-sm font-semibold">
              Amount
              <input value={dollars} onChange={(event) => setDollars(event.target.value)} inputMode="decimal" className="mt-2 h-14 w-full rounded-2xl border border-line px-4 text-2xl font-semibold outline-none focus:border-brand" />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {CHIPS.map((chip) => (
                <button key={chip} type="button" onClick={() => setDollars(String(chip))} className={cn("h-10 rounded-xl border px-4 text-sm font-medium", dollars === String(chip) ? "border-brand text-brand" : "border-line")}>
                  ${chip}
                </button>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p><span className="block text-slate">Minimum</span><span className="font-semibold">$10.00</span></p>
              <p><span className="block text-slate">Credit time</span><span className="font-semibold">Immediate</span></p>
            </div>
            <button type="button" onClick={submit} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-semibold text-surface">
              <Check className="size-4" /> Add play funds
            </button>
          </article>
        </div>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat icon={Wallet} label="Trading Balance" value={money(trading)} note="Live simulated balance" />
            <Stat icon={Layers} label="Total Deposits" value={money(total)} note={`${deposited.length} recorded`} />
          </div>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><Clock className="size-4 text-brand" /> Deposit Status</h2>
              <span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-semibold text-brand">{done ? "Credited" : "Ready"}</span>
            </div>
            <p className="mt-3 text-xl font-semibold">{done ? "Balance updated" : "Waiting for you to add play funds"}</p>
            <p className="mt-1 text-sm text-slate">There is no payment to send. The trading balance updates when you confirm the amount.</p>
            <ol className="mt-4 grid grid-cols-4 text-center text-xs text-slate">
              {["Choose amount", "Confirm", "Credited", "Done"].map((step, index) => (
                <li key={step} className={index === 0 || done ? "font-semibold text-brand" : ""}>{step}</li>
              ))}
            </ol>
          </article>
          <article className="rounded-3xl border border-line bg-surface p-5">
            <h2 className="font-semibold">How a deposit works here</h2>
            <ol className="mt-3 space-y-2 text-sm text-slate">
              {["Pick a label. It does not select a blockchain.", "Enter an amount of play funds.", "Confirm. The trading balance increases.", "Use that balance to activate a plan.", "Nothing leaves this browser."].map((step, index) => (
                <li key={step}><span className="mr-2 font-semibold text-brand">{index + 1}</span>{step}</li>
              ))}
            </ol>
          </article>
          <article className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5">
            <div>
              <p className="flex items-center gap-2 font-semibold"><Shield className="size-4 text-brand" /> Play money only</p>
              <p className="text-sm text-slate">No network, no address, no transfer.</p>
            </div>
            <Link to="/support" className="inline-flex h-10 items-center gap-2 rounded-full border border-brand px-3 text-sm font-semibold text-brand">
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
    <article className="rounded-3xl border border-line bg-surface p-4">
      <p className="flex items-center gap-2 text-xs text-slate"><Icon className="size-4 text-brand" /> {label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
      <p className="text-xs text-slate">{note}</p>
    </article>
  );
}
