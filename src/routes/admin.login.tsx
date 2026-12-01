import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Crown, Eye, EyeOff, Lock, Shield, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { ADMIN_PASSWORD, ADMIN_USERNAME, isAdminAuthed, signInAdmin } from "@/lib/admin/session";

export const Route = createFileRoute("/admin/login")({
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (isAdminAuthed()) navigate({ to: "/admin" });
  }, [navigate]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!signInAdmin(username, password)) {
      setError(true);
      return;
    }
    navigate({ to: "/admin" });
  }

  return (
    <div className="min-h-screen bg-[#f7f5ff] px-4 py-6 text-ink sm:py-8">
      <div className="mx-auto mb-5 flex max-w-md items-center justify-between lg:hidden">
        <Link to="/" className="inline-flex items-center">
          <img
            src="/assets/aistudio/Ally_Invest_Gradient_Logo_31e36206.png"
            alt="Ally Invest"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">Admin Portal</span>
      </div>
      <div className="mx-auto grid max-w-6xl items-center gap-8 lg:grid-cols-2">
        <div className="hidden lg:block">
          <div className="flex items-center gap-3">
            <Link to="/" className="inline-flex items-center">
              <img
                src="/assets/aistudio/Ally_Invest_Ribbon_Logo__1__6c4a3d16.png"
                alt="Ally Invest"
                className="h-20 w-auto object-contain"
              />
            </Link>
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">Admin Portal</span>
          </div>
          <h1 className="mt-8 font-display text-4xl font-semibold tracking-tight sm:text-5xl">Manage, Monitor and Secure <span className="text-brand">Ally Invest</span></h1>
          <p className="mt-4 max-w-md text-slate">A local admin desk for sample users, play balances, tasks, and level settings. Nothing here is a live payout system.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <Feature title="User Management" text="Sample accounts in this preview" />
            <Feature title="Transaction Control" text="Review simulated records" />
            <Feature title="System Oversight" text="Tasks and level settings" />
          </div>
        </div>
        <form onSubmit={submit} className="mx-auto w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-sm sm:p-6 lg:max-w-none">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand"><Crown className="size-5" /></span>
            <div>
              <h2 className="text-xl font-semibold sm:text-2xl">Admin Login</h2>
              <p className="text-sm text-slate">Staff portal</p>
            </div>
          </div>
          <p className="mt-4 rounded-2xl bg-brand-mist px-3 py-3 text-sm">Sign in with <span className="font-semibold">{ADMIN_USERNAME}</span> / <span className="font-semibold">{ADMIN_PASSWORD}</span>.</p>
          <label className="mt-4 block text-sm font-semibold">
            Email or Username
            <span className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-line px-3">
              <UserRound className="size-4 shrink-0 text-slate" />
              <input value={username} onChange={(event) => setUsername(event.target.value)} className="w-full bg-transparent text-base outline-none sm:text-sm" placeholder="Enter your email or username" />
            </span>
          </label>
          <label className="mt-4 block text-sm font-semibold">
            Password
            <span className="mt-2 flex h-12 items-center gap-2 rounded-xl border border-line px-3">
              <Lock className="size-4 shrink-0 text-slate" />
              <input value={password} onChange={(event) => setPassword(event.target.value)} type={show ? "text" : "password"} className="w-full bg-transparent text-base outline-none sm:text-sm" placeholder="Enter your password" />
              <button type="button" onClick={() => setShow((value) => !value)} className="flex size-10 shrink-0 items-center justify-center rounded-lg text-slate" aria-label="Show password">{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
            </span>
          </label>
          <button type="submit" className="mt-5 h-12 w-full rounded-xl bg-brand font-semibold text-surface">Sign In to Admin Portal</button>
          {error ? (
            <div className="mt-4 rounded-2xl border border-danger/30 bg-danger/5 px-3 py-3 text-sm">
              <p className="font-semibold text-danger">Invalid credentials</p>
              <p className="text-slate">The email/username or password you entered is incorrect.</p>
            </div>
          ) : null}
          <div className="mt-5 hidden gap-3 text-xs text-slate sm:grid sm:grid-cols-3">
            <p className="flex items-start gap-2"><Shield className="size-4 shrink-0 text-success" /> Preview login<br />Stored on this device</p>
            <p>Role based access<br />This desk only</p>
            <p>Session control<br />Sign out from the header</p>
          </div>
        </form>
      </div>
    </div>
  );
}

function Feature({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <p className="font-semibold">{title}</p>
      <p className="text-sm text-slate">{text}</p>
    </div>
  );
}
