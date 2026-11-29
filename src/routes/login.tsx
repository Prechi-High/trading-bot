import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot } from "lucide-react";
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

  function submit(event: FormEvent) {
    event.preventDefault();
    const account = signInAccount(email, password);
    if (!account) {
      toast.error("Email or password does not match an account.");
      return;
    }
    navigate({ to: "/home" });
  }

  return (
    <Split
      aside={
        <>
          <div className="mt-10">
            <Pill>
              <Bot className="size-4" /> AI Trading Automation
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Welcome Back to TradeBot</h1>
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
      <form onSubmit={submit} className="space-y-5">
        <div>
          <h2 className="font-display text-4xl font-semibold tracking-tight">Log In</h2>
          <p className="mt-2 text-slate">Access your TradeBot account.</p>
        </div>
        <Field label="Email Address" icon="mail" type="email" required placeholder="Enter your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Field label="Password" icon="lock" secret required placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <div className="text-right">
          <Link to="/forgot" className="text-sm font-semibold text-brand">Forgot Password?</Link>
        </div>
        <BrandButton type="submit">
          Log In <ArrowRight className="size-4" />
        </BrandButton>
        <p className="border-t border-line pt-4 text-center text-sm text-slate">
          Don’t have an account?{" "}
          <Link to="/signup" className="font-semibold text-brand">Sign Up</Link>
        </p>
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-soft p-4">
          <div>
            <p className="text-sm font-semibold">Need Help?</p>
            <p className="text-xs text-slate">Contact our support team anytime.</p>
          </div>
          <Link to="/support" className="rounded-full border border-brand px-3 py-2 text-sm font-semibold text-brand">
            Contact Support
          </Link>
        </div>
      </form>
    </Split>
  );
}
