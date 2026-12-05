import { useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { bootstrapTelegramFn, getTelegramPlatformStatusFn } from "@/lib/telegram";
import { setSessionEmail } from "@/lib/tradebot/session";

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
        // Telegram's official bridge is loaded in the document head by __root.tsx.
        // Keep this bootstrap module browser-only: it must not import account/storage
        // modules that can pull server-side Supabase code into the Telegram bundle.
        const waitForTelegramBridge = async () => {
          for (let attempt = 0; attempt < 30; attempt += 1) {
            const webApp = (window as Window & {
              Telegram?: {
                WebApp?: {
                  initData?: string;
                  ready?: () => void;
                  expand?: () => void;
                };
              };
            }).Telegram?.WebApp;
            if (webApp) return webApp;
            await new Promise((resolve) => setTimeout(resolve, 100));
          }
          return undefined;
        };

        const telegram = await waitForTelegramBridge();

        // In Telegram, initData is the authoritative signal that this is a
        // real Mini App launch. Bootstrap that session FIRST. The platform
        // status endpoint is only needed for normal browser access, so a
        // Supabase/configuration failure cannot prevent a valid Telegram
        // session from even reaching bootstrap.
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
            // The server-side URL validation remains authoritative.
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
