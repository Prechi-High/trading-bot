import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { BrandButton, Field } from "@/components/tradebot/chrome";
import { updatePassword } from "@/lib/tradebot/accounts";

export const Route = createFileRoute("/reset")({
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    setEmail(sessionStorage.getItem("tradebot-reset") ?? "");
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!email) {
      toast.error("Start from Forgot Password.");
      return;
    }
    if (password.length < 8) {
      toast.error("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    if (!updatePassword(email, password)) {
      toast.error("No account found for that reset.");
      return;
    }
    sessionStorage.removeItem("tradebot-reset");
    toast.success("Password updated.");
    navigate({ to: "/login" });
  }

  return (
    <main className="min-h-screen bg-brand-mist px-5 py-10 text-ink">
      <form onSubmit={submit} className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-6 shadow-sm md:p-8">
        <h1 className="font-display text-3xl font-semibold">Set New Password</h1>
        <p className="mt-2 text-sm text-slate">Create a new password for your TradeBot account.</p>
        <div className="mt-6 space-y-4">
          <Field label="New Password" icon="lock" secret required placeholder="Enter new password" value={password} onChange={(event) => setPassword(event.target.value)} />
          <Field label="Confirm New Password" icon="lock" secret required placeholder="Confirm new password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
        </div>
        <BrandButton type="submit" className="mt-6">
          Reset Password <ArrowRight className="size-4" />
        </BrandButton>
        <p className="mt-4 text-center text-sm">
          <Link to="/login" className="font-semibold text-brand">Back to Log In</Link>
        </p>
      </form>
    </main>
  );
}
