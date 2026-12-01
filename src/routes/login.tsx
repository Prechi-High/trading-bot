import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Bot } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandButton, FeatureRow, Field, HeroArt, Pill, Split } from "@/components/tradebot/chrome";
import { signInAccount } from "@/lib/tradebot/accounts";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      const msg = "Please enter your email address and password.";
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await signInAccount(cleanEmail, password);
      if (!res.ok) {
        setErrorMsg(res.error);
        toast.error(res.error);
        return;
      }
      const { useDesk } = await import("@/lib/desk/store");
      await useDesk.getState().switchAccount({
        name: `${res.account.first} ${res.account.last}`.trim(),
        email: res.account.email,
        deskJson: res.deskJson,
      });
      void navigate({ to: "/home" });
    } catch {
      const msg = "Unable to connect right now. Please try again.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Split
      aside={
        <>
          <div className="mt-10">
            <Pill>
              <Bot className="size-4" /> AI Trading Automation
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Welcome Back to Ally Invest</h1>
            <p className="mt-4 max-w-md text-slate">Log in to your account and continue your automated trading journey.</p>
          </div>
          <HeroArt />
          <FeatureRow
            items={[
              { icon: "shield", title: "Secure & Private", text: "Your account and funds are protected." },
              { icon: "zap", title: "Automated Trading", text: "AI-powered market operations." },
              { icon: "bars", title: "Real-Time Tracking", text: "Monitor your income and performance." },
            ]}
          />
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4 sm:space-y-5">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Log In</h2>
          <p className="mt-1.5 text-sm text-slate sm:text-base">Access your Ally Invest account.</p>
        </div>
        <Field
          label="Email Address"
          icon="mail"
          type="email"
          required
          placeholder="Enter your email address"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errorMsg) setErrorMsg("");
          }}
        />
        <Field
          label="Password"
          icon="lock"
          secret
          required
          placeholder="Enter your password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (errorMsg) setErrorMsg("");
          }}
        />
        {errorMsg ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger/5 px-3.5 py-3 text-sm"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" />
            <div className="space-y-1">
              <p className="font-semibold text-danger">{errorMsg}</p>
              <p className="text-xs text-slate">
                Double-check your email and password,{" "}
                <Link to="/forgot" className="font-semibold text-brand hover:underline">
                  reset your password
                </Link>
                , or{" "}
                <Link to="/signup" className="font-semibold text-brand hover:underline">
                  create a new account
                </Link>
                .
              </p>
            </div>
          </div>
        ) : null}
        <div className="text-right">
          <Link to="/forgot" className="inline-block py-1 text-sm font-semibold text-brand">Forgot Password?</Link>
        </div>
        <BrandButton type="submit" disabled={submitting}>
          {submitting ? "Logging In..." : "Log In"} <ArrowRight className="size-4" />
        </BrandButton>
        <p className="border-t border-line pt-4 text-center text-sm text-slate">
          Don’t have an account?{" "}
          <Link to="/signup" className="font-semibold text-brand">Sign Up</Link>
        </p>
        <div className="hidden items-center justify-between gap-3 rounded-2xl bg-brand-soft p-4 sm:flex">
          <div>
            <p className="text-sm font-semibold">Need Help?</p>
            <p className="text-xs text-slate">Contact our support team anytime.</p>
          </div>
          <Link to="/support" className="shrink-0 rounded-full border border-brand px-3 py-2 text-sm font-semibold whitespace-nowrap text-brand">
            Contact Support
          </Link>
        </div>
      </form>
    </Split>
  );
}
