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
          const onboardingStartedAt = Date.now();
          const waitUntil = async (elapsedMs: number) => {
            const remaining = elapsedMs - (Date.now() - onboardingStartedAt);
            if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
          };

          setStage("identity");
          // Run identity verification immediately while the visual onboarding
          // advances at a deliberate, consistent pace.
          const bootstrapPromise = bootstrapTelegramFn({ data: { initData } });
          await waitUntil(1150);
          if (cancelled) return;
          setStage("account");

          await waitUntil(2750);
          if (cancelled) return;
          setStage("bonus");

          await waitUntil(4350);
          if (cancelled) return;
          setStage("sync");

          const result = await bootstrapPromise;
          if (!result.ok) {
            if (!cancelled) {
              setMessage(result.error);
              setBlocked(true);
              setReady(true);
            }
            return;
          }

          if (cancelled) return;
          setSessionEmail(result.email);

          const { useDesk } = await import("@/lib/desk/store");
          await useDesk.getState().switchAccount({
            name: result.name,
            email: result.email,
            deskJson: result.deskJson,
          });

          // Keep the branded initialization moment between 5–8 seconds even
          // when the account and desk are ready almost instantly.
          await waitUntil(6250);
          if (cancelled) return;
          completedTelegramRef.current = true;
          setStage("ready");
          await waitUntil(7250);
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
    const currentStageIndex = STAGES.findIndex((item) => item.id === stage);
    const activeStage = STAGES[Math.max(0, currentStageIndex)] ?? STAGES[0];
    return (
      <div
        className="fixed inset-0 z-[120] flex min-h-[100svh] items-center justify-center overflow-hidden bg-paper px-6 text-ink"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(192,247,121,0.18),transparent_48%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/70 to-transparent" />

        <div className="relative z-10 flex w-full max-w-[360px] flex-col items-center text-center">
          <div className="mb-14 flex items-center gap-2.5">
            <span className="relative flex size-8 items-center justify-center rounded-[11px] bg-ink text-brand shadow-[0_5px_16px_rgba(0,27,46,0.12)]">
              <span className="text-[17px] font-extrabold tracking-[-0.08em]">A</span>
              <span className="absolute -right-1 -top-1 size-2.5 rounded-full border-2 border-paper bg-brand" />
            </span>
            <span className="text-[11px] font-bold tracking-[0.22em] text-ink">ALLY INVEST</span>
          </div>

          <div className="relative mb-9 flex size-[104px] items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-line" />
            <div className="absolute inset-0 rounded-full border-[2px] border-transparent border-t-accent border-r-brand animate-[spin_2.8s_cubic-bezier(0.4,0,0.2,1)_infinite]" />
            <div className="absolute inset-[10px] rounded-full border border-brand/40" />
            <div className="flex size-[58px] items-center justify-center rounded-full bg-brand-mist text-accent">
              {stage === "ready" ? (
                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              ) : (
                <span className="size-2.5 rounded-full bg-brand-deep shadow-[0_0_0_6px_rgba(192,247,121,0.22)] animate-pulse" />
              )}
            </div>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent/75">
            {stage === "ready" ? "Setup complete" : "Your private trading space"}
          </p>
          <h1 className="mt-3 min-h-[2.2em] font-display text-[27px] font-semibold leading-tight tracking-[-0.055em] text-ink">
            {stage === "ready" ? "You’re all set." : activeStage.title}
          </h1>
          <p className="mt-2 min-h-6 text-[13px] leading-relaxed text-slate">
            {stage === "ready" ? "Your dashboard is ready. Welcome to Ally Invest." : activeStage.detail}
          </p>

          <div className="mt-12 flex w-full items-center gap-2" aria-label="Account setup progress">
            {STAGES.map((item, index) => (
              <span
                key={item.id}
                className={`h-[3px] flex-1 overflow-hidden rounded-full transition-colors duration-700 ${index <= currentStageIndex || stage === "ready" ? "bg-brand-deep" : "bg-line"}`}
              />
            ))}
          </div>
          <div className="mt-3 flex w-full items-center justify-between">
            <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate/75">
              {stage === "ready" ? "Complete" : "Setting up your account"}
            </span>
            <span className="font-mono text-[10px] tabular-nums text-slate/70">
              {stage === "ready" ? "100%" : `${Math.round(((currentStageIndex + 1) / STAGES.length) * 100)}%`}
            </span>
          </div>
          <p className="mt-14 text-[9px] font-medium tracking-[0.12em] text-slate/55">
            SECURE · PERSONALIZED · READY WHEN YOU ARE
          </p>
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
