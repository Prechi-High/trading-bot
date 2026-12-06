import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PageGate } from "@/components/page-gate";
import { TelegramBootstrap } from "@/components/telegram-bootstrap";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";

const APP_NAME = "Ally Invest";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      { name: "description", content: "Automated trading built for everyone." },
      { name: "theme-color", content: "#073B3A" },
    ],
    links: [
      { rel: "icon", type: "image/webp", href: "/ally-invest/favicon.webp" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "shortcut icon", type: "image/webp", href: "/ally-invest/favicon.webp" },
      { rel: "shortcut icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css" },
      { rel: "preconnect", href: "https://telegram.org" },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/ally-invest/favicon.webp" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
      },
    ],
  }),
  component: () => (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script src="https://telegram.org/js/telegram-web-app.js?65"></script>
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <TelegramBootstrap>
            <PageGate>
            <Outlet />
            </PageGate>
          </TelegramBootstrap>
        </AuthProvider>
        <Toaster position="top-center" />
        <Scripts />
      </body>
    </html>
  ),
});
