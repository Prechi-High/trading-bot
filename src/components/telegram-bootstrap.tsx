import { useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { bootstrapTelegramFn, getTelegramPlatformStatusFn } from "@/lib/telegram.server";
import { setSessionEmail } from "@/lib/tradebot/accounts";

type Props = { children: ReactNode };

export function TelegramBootstrap({ children }: Props) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      if (pathname.startsWith("/admin")) {
        if (!cancelled) setReady(true);
        return;
      }

      try {
        if (!(window as Window & { Telegram?: unknown }).Telegram) {
          await new Promise<void>((resolve) => {
            const existing = document.querySelector('script[data-telegram-web-app="true"]') as HTMLScriptElement | null;
            if (existing) {
              if ((window as Window & { Telegram?: unknown }).Telegram) resolve();
              else existing.addEventListener("load", () => resolve(), { once: true });
              return;
            }
            const script = document.createElement("script");
            script.src = "https://telegram.org/js/telegram-web-app.js?65";
            script.async = true;
            script.dataset.telegramWebApp = "true";
            script.addEventListener("load", () => resolve(), { once: true });
            script.addEventListener("error", () => resolve(), { once: true });
            document.head.appendChild(script);
          });
        }

        const status = await getTelegramPlatformStatusFn();
        const telegram = (window as Window & {
          Telegram?: { WebApp?: { initData?: string; ready?: () => void; expand?: () => void } };
        }).Telegram?.WebApp;

        // If Telegram is opening an old deployment URL, do not let that
        // obscure the real configuration problem as an auth/signature failure.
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
                  ". Save/verify the Telegram bot again in Admin so its menu button points to the current app."
                );
                setBlocked(true);
                setReady(true);
              }
              return;
            }
          } catch {
            // The server-side URL validation remains authoritative.
          }
        }

        // Telegram can populate WebApp data immediately, but on some clients the
        // WebView bridge finishes initializing a moment after the script loads.
        telegram?.ready?.();
        telegram?.expand?.();

        const readTelegramInitData = () => {
          const webAppData = telegram?.initData?.trim() || "";
          if (webAppData) return webAppData;

          // Defensive fallback for Telegram clients that expose the raw payload
          // in the URL before the WebApp object has finished hydrating.
          const candidates = [
            new URLSearchParams(window.location.search).get("tgWebAppData") || "",
            new URLSearchParams(window.location.hash.replace(/^#/, "")).get("tgWebAppData") || "",
          ];
          return candidates.find(Boolean)?.trim() || "";
        };

        const initData = readTelegramInitData();

        if (initData) {
          const result = await bootstrapTelegramFn({ data: { initData } });
          if (!result.ok) {
            if (!cancelled) {
              setMessage(result.error);
              setBlocked(true);
              setReady(true);
            }
            return;
          }

          setSessionEmail(result.email);
          const { useDesk } = await import("@/lib/desk/store");
          await useDesk.getState().switchAccount({
            name: result.name,
            email: result.email,
            deskJson: result.deskJson,
          });

          if (!cancelled && pathname === "/login") {
            void navigate({ to: "/home" });
          }
          if (!cancelled) setReady(true);
          return;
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
          setMessage("Unable to initialize the application.");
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
    return <div className="fixed inset-0 z-[120] bg-paper" aria-busy="true" />;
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
