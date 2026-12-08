import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Shell } from "@/components/desk/shell";
import { money } from "@/lib/desk/model";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";
import { createWessPayDepositFn, getWessPayStatusFn, reconcileWessPayDepositFn } from "@/lib/tradebot/wesspay-server";

export const Route = createFileRoute("/deposit")({
  component: DepositPage,
});

const METHODS = ["Direct Deposit", "Bank Transfer", "Wallet Top-up"] as const;
const CHIPS = [50, 100, 250, 500];

function DepositPage() {
  const trading = useDesk((s) => s.tradingCents);
  const [dollars, setDollars] = useState("100");
  const [minimumDepositCents, setMinimumDepositCents] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getWessPayStatusFn()
      .then((status) => {
        const value = Number(status.minimumDepositCents);
        if (!Number.isFinite(value)) throw new Error("Minimum deposit is unavailable.");
        setMinimumDepositCents(Math.max(0, Math.round(value)));
      })
      .catch(() => setMinimumDepositCents(null));
  }, []);

  async function proceedToPayment() {
    const cents = Math.round(Number(dollars || 0) * 100);
    if (minimumDepositCents == null) {
      toast.error("Deposit minimum is unavailable. Please try again.");
      return;
    }
    if (!Number.isFinite(cents) || cents < minimumDepositCents) {
      toast.error(`Minimum deposit is ${(minimumDepositCents / 100).toFixed(2)}.`);
      return;
    }

    setBusy(true);
    try {
      const ownerKey = useDesk.getState().profile.email;
      const result = await createWessPayDepositFn({
        data: {
          ownerKey,
          purpose: "normal_deposit",
          expectedAmountCents: cents,
        },
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      const paymentUrl = String(result.payment?.metadata?.payment_url || "").trim();
      if (!paymentUrl) {
        toast.error("Payment checkout was not returned. Please try again.");
        return;
      }

      // Keep a minimal local pointer so the return page can identify the
      // payment without putting the user's email or payment details in the URL.
      try {
        window.localStorage.setItem(
          "ally-invest.pending-deposit",
          JSON.stringify({
            paymentId: result.payment.id,
            trackId: result.payment.provider_track_id,
            orderId: result.payment.order_id,
          }),
        );
      } catch {
        // Local storage is only a convenience; server-side ownership is authoritative.
      }

      // Open the WessPay hosted payment flow in the same tab. The user sees
      // WessPay's network selector, address/QR and payment instructions directly.
      window.location.assign(paymentUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not start payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <Link to="/account" className="inline-flex items-center py-1 text-sm font-semibold text-brand hover:underline">
        ← Back to Account
      </Link>

      <div className="mx-auto mt-5 max-w-2xl">
        <div className="text-center">
          <h1 className="page-title font-display font-semibold tracking-tight sm:text-4xl">Deposit</h1>
          <p className="mt-1 text-sm text-slate">Choose how much you want to add to your trading balance.</p>
        </div>

        <article className="card-surface live-panel mt-5 rounded-[1.75rem] p-6 text-surface sm:p-8">
          <div className="relative">
            <span className="live-orb" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Trading balance</p>
            <p className="mt-2 font-mono text-3xl font-semibold tabular-nums sm:text-4xl">{money(trading)}</p>
            <p className="mt-2 max-w-md text-sm text-white/80">
              Select your deposit amount, then proceed to secure payment. WessPay will handle the network, wallet address and QR code.
            </p>
          </div>
        </article>

        <article className="card-surface surface-panel mt-4 rounded-3xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-semibold">How much do you want to deposit?</h2>

          <label className="mt-4 block">
            <span className="text-sm font-semibold text-slate">Amount (USD)</span>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-mono text-xl font-semibold text-slate">$</span>
              <input
                value={dollars}
                onChange={(event) => setDollars(event.target.value)}
                inputMode="decimal"
                autoComplete="off"
                className="h-14 w-full rounded-2xl border border-line bg-surface pl-9 pr-4 font-mono text-2xl font-semibold tabular-nums outline-none transition-all focus:border-brand focus:ring-3 focus:ring-brand/12"
              />
            </div>
          </label>

          <div className="mt-3 grid grid-cols-4 gap-2">
            {CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDollars(String(chip))}
                className={cn(
                  "btn-tactile min-h-11 rounded-xl border px-2 font-mono text-sm font-semibold tabular-nums",
                  dollars === String(chip) ? "border-brand icon-tile" : "border-line hover:border-brand/40",
                )}
              >
                ${chip}
              </button>
            ))}
          </div>

          <div className="mt-4 rounded-2xl surface-soft p-4">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-slate">Minimum deposit</span>
              <span className="font-mono font-semibold">
                {minimumDepositCents == null ? "Loading…" : `${(minimumDepositCents / 100).toFixed(2)}`}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-slate">Payment method</span>
              <span className="font-semibold">Crypto payment</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void proceedToPayment()}
            disabled={busy || minimumDepositCents == null}
            className="btn-tactile mt-5 inline-flex h-13 w-full items-center justify-center rounded-xl bg-brand px-4 font-semibold text-surface shadow-sm hover:bg-brand-deep hover:shadow-md hover:shadow-brand/20 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Preparing secure payment…" : "Proceed to Payment →"}
          </button>

          <p className="mt-3 text-center text-xs text-slate">
            You will be taken directly to the secure payment page to choose your network and complete the deposit.
          </p>
        </article>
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
