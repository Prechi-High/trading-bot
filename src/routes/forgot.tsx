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

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      if (!(await findAccount(email))) {
        setError("No Ally Invest account uses that email.");
        setSent("");
        return;
      }
      setError("");
      sessionStorage.setItem("tradebot-reset", email.trim());
      setSent(email.trim());
    } catch {
      setError("Could not verify account right now.");
    }
  }

  return (
    <main className="min-h-screen bg-brand-mist text-ink">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center gap-6 px-4 py-6 sm:px-5 sm:py-8 lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-8">
        <div className="flex items-center justify-between lg:hidden">
          <Mark />
          <Link to="/login" className="text-xs font-semibold text-brand">Back to Log In</Link>
        </div>
        <section className="hidden lg:block">
          <Mark variant="stacked" />
          <div className="mt-10">
            <Pill>
              <Bot className="size-4" /> AI Trading Automation
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Reset Your Access</h1>
            <p className="mt-4 max-w-md text-slate">
              No worries. You can quickly recover your Ally Invest account and get back to your trading journey.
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
        <div className="w-full space-y-4">
          {!sent ? (
            <form onSubmit={submit} className="rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 md:p-8">
              <h2 className="font-display text-2xl font-semibold sm:text-4xl">Forgot Password?</h2>
              <p className="mt-2 text-sm text-slate sm:text-base">
                Enter the email address linked to your Ally Invest account to reset your password.
              </p>
              <div className="mt-5">
                <Field label="Email Address" icon="mail" type="email" required placeholder="Enter your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
              <p className="mt-3 min-h-5 text-sm text-danger">{error}</p>
              <BrandButton type="submit" className="mt-2">
                Continue <ArrowRight className="size-4" />
              </BrandButton>
              <p className="mt-5 border-t border-line pt-4 text-center">
                <Link to="/login" className="text-sm font-semibold text-brand">Back to Log In</Link>
              </p>
            </form>
          ) : (
            <div className="grid gap-4">
              <section className="rounded-3xl border border-line bg-surface p-5 text-center shadow-sm sm:p-6">
                <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-success/10 text-success">
                  <MailCheck className="size-8" />
                </div>
                <h2 className="mt-4 text-2xl font-semibold">Reset Link Ready</h2>
                <p className="mt-2 text-sm text-slate">
                  Account verified for <span className="font-semibold text-ink">{sent}</span>. Continue below to set your new password.
                </p>
                <button
                  type="button"
                  className="mt-5 h-12 w-full rounded-xl bg-brand text-sm font-semibold text-surface"
                  onClick={() => navigate({ to: "/reset" })}
                >
                  Set a New Password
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
