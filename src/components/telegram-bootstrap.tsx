import { useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { bootstrapTelegramFn, getTelegramPlatformStatusFn } from "@/lib/telegram";
import { setSessionEmail } from "@/lib/tradebot/session";

type Props = { children: ReactNode };

export function TelegramBootstrap({ children }: Props) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [blocked, setBlocked] = useState(false);
  const [message, setMessage] = useState("");
  const [checkingRoot, setCheckingRoot] = useState(pathname === "/");
  const completedTelegramRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      if (pathname.startsWith("/admin") || completedTelegramRef.current) return;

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
        if (!telegram && pathname === "/") {
          setCheckingRoot(false);
        }

        // Telegram users should never see the public landing page. Move them
        // straight into the dashboard as soon as the Telegram bridge is ready;
        // account bootstrap continues in the background.
        if (telegram && pathname === "/") {
          await navigate({ to: "/home", replace: true });
          if (cancelled) return;
          setCheckingRoot(false);
        }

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
          // Bootstrap in the background. The dashboard is no longer blocked by
          // an onboarding/preloader animation while the account is initialized.
          const result = await bootstrapTelegramFn({ data: { initData } });

          if (cancelled) return;

          if (!result.ok) {
            setMessage(result.error);
            setBlocked(true);
            return;
          }

          setSessionEmail(result.email);

          const { useDesk } = await import("@/lib/desk/store");
          await useDesk.getState().switchAccount({
            name: result.name,
            email: result.email,
            deskJson: result.deskJson,
          });

          if (cancelled) return;
          completedTelegramRef.current = true;

          if (pathname !== "/home") {
            await navigate({ to: "/home", replace: true });
          }
          setCheckingRoot(false);
          return;
        }

        const status = await getTelegramPlatformStatusFn();

        if (status.miniAppUrl) {
          try {
            const configuredOrigin = new URL(status.miniAppUrl).origin;
            if (configuredOrigin !== window.location.origin) {
              if (!cancelled) {
                setCheckingRoot(false);
                setMessage(
                  "This Mini App was opened from an old deployment URL (" +
                    window.location.origin +
                    "). The configured Telegram Mini App is " +
                    configuredOrigin +
                    ". Save/verify the Telegram bot again in Admin so its menu button points to the current app.",
                );
                setBlocked(true);
              }
              return;
            }
          } catch {
            // Server-side URL validation remains authoritative.
          }
        }

        setCheckingRoot(false);

        if (!status.webAccessEnabled) {
          if (!cancelled) {
            setMessage("This application is currently available only inside the Telegram Mini App.");
            setBlocked(true);
          }
          return;
        }
      } catch (error) {
        if (!cancelled) {
          setCheckingRoot(false);
          toast.error(error instanceof Error ? error.message : "Unable to initialize the application.");
          setMessage(error instanceof Error ? error.message : "Unable to initialize the application.");
          setBlocked(true);
        }
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [navigate, pathname]);

  // Never paint the public landing page while a Telegram Mini App launch is
  // being resolved. This prevents the landing page from flashing in Telegram.
  const telegramAlreadyPresent =
    typeof window !== "undefined" &&
    Boolean(
      (window as Window & { Telegram?: { WebApp?: unknown } }).Telegram?.WebApp ||
      new URLSearchParams(window.location.search).has("tgWebAppData") ||
      new URLSearchParams(window.location.hash.replace(/^#/, "")).has("tgWebAppData"),
    );

  if (pathname === "/" && (checkingRoot || telegramAlreadyPresent)) {
    return <TelegramDashboardSkeleton />;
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


function TelegramDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-white px-4 py-5 text-ink" aria-label="Loading dashboard">
      <div className="mx-auto max-w-5xl animate-pulse">
        <div className="flex items-center justify-between gap-4">
          <div className="h-10 w-36 rounded-xl bg-slate-100" />
          <div className="flex gap-2">
            <div className="size-10 rounded-full bg-slate-100" />
            <div className="size-10 rounded-full bg-slate-100" />
            <div className="size-10 rounded-full bg-slate-100" />
          </div>
        </div>
        <div className="mt-8 h-7 w-64 rounded-lg bg-slate-100" />
        <div className="mt-5 h-48 rounded-3xl bg-slate-100" />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="h-24 rounded-3xl bg-slate-100" />
          <div className="h-24 rounded-3xl bg-slate-100" />
        </div>
        <div className="mt-4 h-64 rounded-3xl bg-slate-100" />
        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="h-24 rounded-2xl bg-slate-100" />
          <div className="h-24 rounded-2xl bg-slate-100" />
          <div className="h-24 rounded-2xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
