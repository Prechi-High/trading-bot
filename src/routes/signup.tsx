import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bot } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandButton, FeatureRow, Field, HeroArt, Pill, Split } from "@/components/tradebot/chrome";
import { saveAccount } from "@/lib/tradebot/accounts";

export const Route = createFileRoute("/signup")({
  component: SignupPage,
});

function SignupPage() {
  const navigate = useNavigate();
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [agree, setAgree] = useState(false);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      toast.error("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!agree) {
      toast.error("Agree to the terms to continue.");
      return;
    }
    saveAccount({ first, last, email, password });
    toast.success(code ? `Referral ${code} noted.` : "Account created.");
    navigate({ to: "/home" });
  }

  return (
    <Split
      aside={
        <>
          <div className="mt-10">
            <Pill>
              <Bot className="size-4" /> Automated Trading Platform
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Create Your Trading Account</h1>
            <p className="mt-4 max-w-md text-slate">Join TradeBot and start earning with AI-powered, automated trading.</p>
          </div>
          <HeroArt />
          <FeatureRow
            items={[
              { icon: "zap", title: "Automated Trading", text: "Let our bot trade the market for you." },
              { icon: "shield", title: "Secure & Reliable", text: "Your account and funds are protected." },
              { icon: "bars", title: "Track Your Growth", text: "Monitor income, cycles and performance." },
            ]}
          />
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <div>
          <h2 className="font-display text-4xl font-semibold tracking-tight">Sign Up</h2>
          <p className="mt-2 text-slate">Create your TradeBot account in a few steps.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="First Name" icon="user" required placeholder="Enter your first name" value={first} onChange={(event) => setFirst(event.target.value)} />
          <Field label="Last Name" icon="user" required placeholder="Enter your last name" value={last} onChange={(event) => setLast(event.target.value)} />
        </div>
        <Field label="Email Address" icon="mail" type="email" required placeholder="Enter your email address" value={email} onChange={(event) => setEmail(event.target.value)} />
        <Field label="Password" icon="lock" secret required placeholder="Create a strong password" value={password} onChange={(event) => setPassword(event.target.value)} />
        <Field label="Confirm Password" icon="lock" secret required placeholder="Re-enter your password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
        <Field label="Referral Code (Optional)" icon="users" placeholder="Enter referral code" value={code} onChange={(event) => setCode(event.target.value)} />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" checked={agree} onChange={(event) => setAgree(event.target.checked)} className="mt-1 accent-brand" />
          <span>
            I agree to the <Link to="/support" className="font-semibold text-brand">Terms of Service</Link> and{" "}
            <Link to="/support" className="font-semibold text-brand">Privacy Policy</Link>.
          </span>
        </label>
        <BrandButton type="submit">
          Create Account <ArrowRight className="size-4" />
        </BrandButton>
        <p className="border-t border-line pt-4 text-center text-sm text-slate">
          Already have an account? <Link to="/login" className="font-semibold text-brand">Log In</Link>
        </p>
      </form>
    </Split>
  );
}
