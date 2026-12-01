import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Bot, Check } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandButton, FeatureRow, Field, HeroArt, Pill, Split } from "@/components/tradebot/chrome";
import { saveAccount } from "@/lib/tradebot/accounts";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { ref?: string } => ({
    ref: typeof search.ref === "string" && search.ref ? search.ref : undefined,
  }),
  component: SignupPage,
});

const STEPS = [
  { id: 1, title: "Your Details", subtitle: "Tell us your name and email address." },
  { id: 2, title: "Create Password", subtitle: "Set a strong password to protect your account." },
  { id: 3, title: "Referral & Terms", subtitle: "Add a referral code if you have one and finish up." },
] as const;

function SignupPage() {
  const navigate = useNavigate();
  const { ref = "" } = Route.useSearch();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState(ref);
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ref) setCode(ref);
  }, [ref]);

  const currentStep = STEPS[step - 1];
  const passwordLongEnough = password.length >= 8;
  const passwordsMatch = confirm.length > 0 && password === confirm;

  function validateStepOne() {
    if (!first.trim() || !last.trim()) {
      toast.error("Enter your first and last name.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error("Enter a valid email address.");
      return false;
    }
    return true;
  }

  function validateStepTwo() {
    if (password.length < 8) {
      toast.error("Use at least 8 characters.");
      return false;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return false;
    }
    return true;
  }

  function nextStep() {
    if (step === 1 && validateStepOne()) {
      setStep(2);
      return;
    }
    if (step === 2 && validateStepTwo()) {
      setStep(3);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step < 3) {
      nextStep();
      return;
    }
    if (submitting) return;
    if (!validateStepOne()) {
      setStep(1);
      return;
    }
    if (!validateStepTwo()) {
      setStep(2);
      return;
    }
    if (!agree) {
      toast.error("Agree to the terms to continue.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await saveAccount({ first, last, email, password, referralCode: code });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const { useDesk } = await import("@/lib/desk/store");
      await useDesk.getState().switchAccount({
        name: `${res.account.first} ${res.account.last}`.trim(),
        email: res.account.email,
        deskJson: res.deskJson,
      });
      toast.success(
        code.trim()
          ? res.referralApplied
            ? `Account created and referral ${code.trim().toUpperCase()} credited.`
            : "Account created. Referral code was not matched."
          : "Account created.",
      );
      void navigate({ to: "/home" });
    } catch {
      toast.error("Could not reach the database.");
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
              <Bot className="size-4" /> Automated Trading Platform
            </Pill>
            <h1 className="mt-5 font-display text-5xl font-semibold tracking-tight">Create Your Trading Account</h1>
            <p className="mt-4 max-w-md text-slate">Join Ally Invest and start earning with AI-powered, automated trading.</p>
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
          <div className="flex items-center justify-between gap-2 text-xs font-semibold tracking-wide text-brand uppercase">
            <span>Step {step} of {STEPS.length}</span>
            <span className="text-slate normal-case">{currentStep.title}</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
            {STEPS.map((item) => (
              <span
                key={item.id}
                className={cn(
                  "h-1.5 rounded-full transition-colors",
                  item.id <= step ? "bg-brand" : "bg-brand-soft",
                )}
              />
            ))}
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{currentStep.title}</h2>
          <p className="mt-1 text-sm text-slate">{currentStep.subtitle}</p>
        </div>

        {step === 1 ? (
          <div className="space-y-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field
                label="First Name"
                icon="user"
                required
                placeholder="First name"
                value={first}
                onChange={(event) => setFirst(event.target.value)}
              />
              <Field
                label="Last Name"
                icon="user"
                required
                placeholder="Last name"
                value={last}
                onChange={(event) => setLast(event.target.value)}
              />
            </div>
            <Field
              label="Email Address"
              icon="mail"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3.5">
            <Field
              label="Password"
              icon="lock"
              secret
              required
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Field
              label="Confirm Password"
              icon="lock"
              secret
              required
              placeholder="Re-enter your password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
            <div className="flex flex-wrap gap-3 text-xs">
              <span className={cn("inline-flex items-center gap-1.5 font-medium", passwordLongEnough ? "text-success" : "text-slate")}>
                <Check className="size-3.5" /> 8+ characters
              </span>
              <span className={cn("inline-flex items-center gap-1.5 font-medium", passwordsMatch ? "text-success" : "text-slate")}>
                <Check className="size-3.5" /> Passwords match
              </span>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-brand-mist px-3.5 py-3 text-sm">
              <p className="text-xs font-medium text-slate">Account summary</p>
              <p className="mt-0.5 font-semibold text-ink">{first.trim()} {last.trim()}</p>
              <p className="truncate text-xs text-slate">{email.trim()}</p>
            </div>
            <Field
              label="Referral Code (Optional)"
              icon="users"
              placeholder="Enter referral code if invited"
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            {ref ? (
              <p className="text-xs font-medium text-brand">Referral code {ref.toUpperCase()} pre-filled from your invite link.</p>
            ) : null}
            <label className="flex min-h-11 items-start gap-2.5 rounded-xl border border-line px-3 py-2.5 text-sm">
              <input
                type="checkbox"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-brand"
              />
              <span className="leading-snug">
                I agree to the{" "}
                <Link to="/support" className="font-semibold text-brand">Terms of Service</Link> and{" "}
                <Link to="/support" className="font-semibold text-brand">Privacy Policy</Link>.
              </span>
            </label>
          </div>
        ) : null}

        <div className="flex gap-2.5 pt-1">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-brand-mist"
            >
              <ArrowLeft className="size-4" /> Back
            </button>
          ) : null}
          {step < 3 ? (
            <BrandButton type="button" onClick={nextStep}>
              Continue <ArrowRight className="size-4" />
            </BrandButton>
          ) : (
            <BrandButton type="submit" disabled={submitting}>
              {submitting ? "Creating Account..." : "Create Account"} <ArrowRight className="size-4" />
            </BrandButton>
          )}
        </div>

        <p className="border-t border-line pt-4 text-center text-sm text-slate">
          Already have an account? <Link to="/login" className="font-semibold text-brand">Log In</Link>
        </p>
      </form>
    </Split>
  );
}
