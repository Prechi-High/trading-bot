import { createFileRoute, Link } from "@tanstack/react-router";
import { Mark } from "@/components/tradebot/chrome";

export const Route = createFileRoute("/support")({
  component: SupportPage,
});

function SupportPage() {
  return (
    <main className="min-h-screen bg-brand-mist px-5 py-8 text-ink">
      <div className="mx-auto max-w-xl">
        <Mark />
        <section id="support" className="mt-8 rounded-3xl border border-line bg-surface p-6">
          <h1 className="font-display text-3xl font-semibold">Support</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate">
            TradeBot support is available from the desk. This preview stores your login on this device only. Password reset continues in the app because no email is sent.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-slate">
            Terms of Service and Privacy Policy: balances here are simulated. Nothing is sent to a bank or a crypto wallet.
          </p>
          <Link to="/login" className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand px-4 text-sm font-semibold text-surface">
            Back to Log In
          </Link>
        </section>
      </div>
    </main>
  );
}
