import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot, Lock, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { BrandButton, FeatureRow, Field, Mark, Pill } from "@/components/tradebot/chrome";
import { findAccount } from "@/lib/tradebot/accounts";

export const Route = createFileRoute("/forgot")({
  component: ForgotPage,
});

function ForgotPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState("");

  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!findAccount(email)) {
      setError("No TradeBot account uses that email.");
      setSent("");
      return;
    }
    setError("");
    sessionStorage.setItem("tradebot-reset", email.trim());
    setSent(email.trim());
  }

  return (
    <main className="min-h-screen bg-brand-mist text-ink">
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-5 py-8 lg:grid-cols-[1fr_1.1fr]">
        <section>
          <Mark />
          <div className="mt-10">
            <Pill>
              <Bot className="size-4" /> AI Trading Automation
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Reset Your Access</h1>
            <p className="mt-4 max-w-md text-slate">
              No worries. You can quickly recover your TradeBot account and get back to your trading journey.
            </p>
          </div>
          <div className="relative mt-8 h-56">
            <div className="absolute top-6 left-10 flex size-36 items-center justify-center rounded-3xl bg-brand text-surface">
              <Lock className="size-14" />
            </div>
          </div>
          <FeatureRow
            items={[
              { icon: "shield", title: "Secure Recovery", text: "A safe and verified reset process." },
              { icon: "zap", title: "Fast & Simple", text: "Get back to trading in minutes." },
              { icon: "headphones", title: "Always Supported", text: "Need help? Our team is here for you." },
            ]}
          />
        </section>
        <div className="space-y-4">
          {!sent ? (
            <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-6 shadow-sm md:p-8">
              <h2 className="font-display text-4xl font-semibold">Forgot Password?</h2>
              <p className="mt-2 text-slate">
                Enter the email address linked to your TradeBot account. We’ll send you a secure link to reset your password.
              </p>
              <div className="mt-6">
                <Field label="Email Address" icon="mail" type="email" required placeholder="Enter your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <p className="mt-3 min-h-5 text-sm text-danger">{error}</p>
              <BrandButton type="submit" className="mt-2">
                Send Reset Link <ArrowRight className="size-4" />
              </BrandButton>
              <p className="mt-6 border-t border-line pt-4 text-center">
                <Link to="/login" className="text-sm font-semibold text-brand">Back to Log In</Link>
              </p>
            </form>
          ) : (
            <div className="grid gap-4">
              <section className="rounded-3xl border border-line bg-surface p-6 text-center shadow-sm">
                <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-success/10 text-success">
                  <MailCheck className="size-8" />
                </div>
                <h2 className="mt-4 text-2xl font-semibold">Reset Link Sent!</h2>
                <p className="mt-2 text-sm text-slate">
                  We’ve sent a password reset link to <span className="font-semibold text-ink">{sent}</span>. Please check your inbox (and spam folder) and follow the instructions to set a new password.
                </p>
                <p className="mt-3 text-xs text-slate">This preview has no inbox, so you can continue here.</p>
                <button
                  type="button"
                  className="mt-5 h-11 w-full rounded-xl bg-brand-soft text-sm font-semibold text-brand"
                  onClick={() => navigate({ to: "/reset" })}
                >
                  Set a new password
                </button>
                <Link to="/login" className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-soft text-sm font-semibold text-brand">
                  Back to Log In
                </Link>
              </section>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
