import { useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { bootstrapTelegramFn, getTelegramPlatformStatusFn } from "@/lib/telegram";
import { setSessionEmail } from "@/lib/tradebot/session";

type Props = { children: ReactNode };
type BootStage = "identity" | "account" | "bonus" | "sync" | "ready";

const STAGES: Array<{ id: Exclude<BootStage, "ready">; title: string; detail: string }> = [
  { id: "identity", title: "Verifying your identity", detail: "Securing your Telegram connection" },
  { id: "account", title: "Preparing your account", detail: "Creating your personal trading space" },
  { id: "bonus", title: "Setting up your welcome bonus", detail: "Preparing your starter reward and dashboard" },
  { id: "sync", title: "Synchronizing your desk", detail: "Loading your account and preferences" },
];

export function TelegramBootstrap({ children }: Props) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [message, setMessage] = useState("");
  const [stage, setStage] = useState<BootStage>("identity");
  const completedTelegramRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      if (pathname.startsWith("/admin")) {
        if (!cancelled) setReady(true);
        return;
      }

      if (completedTelegramRef.current) {
        if (!cancelled) setReady(true);
        return;
      }

      try {
        const waitForTelegramBridge = async () => {
          for (let attempt = 0; attempt < 30; attempt += 1) {
            const webApp = (window as Window & {
              Telegram?: { WebApp?: { initData?: string; ready?: () => void; expand?: () => void } };
            }).Telegram?.WebApp;
            if (webApp) return webApp;
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          return undefined;
        };

        const telegram = await waitForTelegramBridge();
        telegram?.ready?.();
        telegram?.expand?.();

        const readTelegramInitData = () => {
          const webAppData = telegram?.initData?.trim() || "";
          if (webAppData) return webAppData;
          const candidates = [
            new URLSearchParams(window.location.search).get("tgWebAppData") || "",
            new URLSearchParams(window.location.hash.replace(/^#/, "")).get("tgWebAppData") || "",
          ];
          return candidates.find(Boolean)?.trim() || "";
        };

        const initData = readTelegramInitData();

        if (initData) {
          setStage("identity");
          const result = await bootstrapTelegramFn({ data: { initData } });
          if (!result.ok) {
            if (!cancelled) {
              setMessage(result.error);
              setBlocked(true);
              setReady(true);
            }
            return;
          }

          if (cancelled) return;
          setStage("account");
          setSessionEmail(result.email);
          await new Promise((resolve) => setTimeout(resolve, 420));

          // The server has created or recovered the Telegram-linked account.
          // Keep the onboarding stages visible while preparing the desk.
          setStage("bonus");
          await new Promise((resolve) => setTimeout(resolve, 420));
          const { useDesk } = await import("@/lib/desk/store");
          setStage("sync");
          await useDesk.getState().switchAccount({
            name: result.name,
            email: result.email,
            deskJson: result.deskJson,
          });

          if (cancelled) return;
          completedTelegramRef.current = true;
          setStage("ready");
          await new Promise((resolve) => setTimeout(resolve, 850));
          if (cancelled) return;

          if (pathname !== "/home") {
            await navigate({ to: "/home", replace: true });
          }
          if (!cancelled) setReady(true);
          return;
        }

        const status = await getTelegramPlatformStatusFn();
        if (status.miniAppUrl) {
          try {
            const configuredOrigin = new URL(status.miniAppUrl).origin;
            if (configuredOrigin !== window.location.origin) {
              if (!cancelled) {
                setMessage(
                  "This Mini App was opened from an old deployment URL (" +
                    window.location.origin +
                    "). The configured Telegram Mini App is " +
                    configuredOrigin +
                    ". Save/verify the Telegram bot again in Admin so its menu button points to the current app.",
                );
                setBlocked(true);
                setReady(true);
              }
              return;
            }
          } catch {
            // Server-side URL validation remains authoritative.
          }
        }

        if (!status.webAccessEnabled) {
          if (!cancelled) {
            setMessage("This application is currently available only inside the Telegram Mini App.");
            setBlocked(true);
            setReady(true);
          }
          return;
        }

        if (!cancelled) setReady(true);
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to initialize the application.");
          setMessage(error instanceof Error ? error.message : "Unable to initialize the application.");
          setBlocked(true);
          setReady(true);
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [navigate, pathname]);

  if (!ready) {
    return (
      <div className="fixed inset-0 z-[120] flex min-h-screen items-center justify-center overflow-hidden bg-[#100d1d] px-6 text-white" aria-busy="true">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(124,91,255,0.24),transparent_58%)]" />
        <div className="absolute -left-24 top-1/4 size-72 rounded-full bg-violet-600/10 blur-3xl animate-pulse" />
        <div className="absolute -right-24 bottom-1/4 size-72 rounded-full bg-indigo-400/10 blur-3xl animate-pulse" />
        <div className="relative z-10 w-full max-w-sm text-center">
          <div className="relative mx-auto mb-9 flex size-24 items-center justify-center">
            <div className="absolute inset-0 rounded-[2rem] border border-violet-300/25 animate-[spin_8s_linear_infinite]" />
            <div className="absolute inset-2 rounded-[1.6rem] border border-violet-300/20 animate-[spin_6s_linear_infinite_reverse]" />
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 to-indigo-600 text-2xl font-black shadow-[0_0_55px_rgba(139,92,246,0.4)]">A</div>
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.38em] text-violet-200/70">Ally Invest · Private Desk</p>
          {stage === "ready" ? (
            <>
              <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight">Your account is ready.</h1>
              <p className="mt-3 text-sm text-white/55">Welcome aboard. Opening your trading desk…</p>
              <div className="mx-auto mt-7 flex size-10 items-center justify-center rounded-full border border-emerald-300/40 bg-emerald-300/10 text-emerald-300">✓</div>
            </>
          ) : (
            <>
              <h1 className="mt-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">Getting your desk ready</h1>
              <p className="mt-2 text-sm text-white/45">A few seconds. Then you’re in.</p>
              <div className="mt-10 space-y-4 text-left">
                {STAGES.map((item, index) => {
                  const currentIndex = STAGES.findIndex((entry) => entry.id === stage);
                  const complete = index < currentIndex;
                  const current = item.id === stage;
                  return (
                    <div key={item.id} className={`flex items-center gap-3 transition-all duration-500 ${current ? "opacity-100" : complete ? "opacity-75" : "opacity-30"}`}>
                      <span className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs ${complete ? "border-emerald-300/50 bg-emerald-300/10 text-emerald-300" : current ? "border-violet-300/60 bg-violet-300/15 text-violet-100" : "border-white/15 text-white/50"}`}>
                        {complete ? "✓" : current ? <span className="size-2 rounded-full bg-violet-200 animate-pulse" /> : String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium ${current ? "text-white" : "text-white/75"}`}>{item.title}</p>
                        <p className="mt-0.5 text-xs text-white/40">{item.detail}</p>
                      </div>
                      {current ? <span className="ml-auto text-[10px] font-semibold uppercase tracking-widest text-violet-200/70">Working</span> : null}
                    </div>
                  );
                })}
              </div>
              <div className="mt-9 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-violet-400 to-indigo-300 transition-all duration-700" style={{ width: `${Math.max(8, ((STAGES.findIndex((item) => item.id === stage) + 1) / STAGES.length) * 100)}%` }} />
              </div>
              <p className="mt-3 text-[10px] uppercase tracking-[0.24em] text-white/30">Secure connection · Personalized workspace</p>
            </>
          )}
        </div>
      </div>
    );
  }

  if (blocked) {
    return (
      <div className="min-h-screen bg-paper px-5 py-16 text-ink">
        <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-6 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-2xl">✦</div>
          <h1 className="mt-5 font-display text-2xl font-semibold">Telegram Mini App Required</h1>
          <p className="mt-2 text-sm text-slate">{message}</p>
          <p className="mt-4 text-xs text-slate">Open the Ally Invest Mini App from the configured Telegram bot to continue.</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
