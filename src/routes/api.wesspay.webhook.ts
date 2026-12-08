import { createFileRoute } from "@tanstack/react-router";
import { getWessPayCredentialDiagnosticForWebhookToken, handleWessPayWebhook } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay/webhook")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        if (url.searchParams.get("diagnostic") !== "1") {
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        try {
          const diagnostic = await getWessPayCredentialDiagnosticForWebhookToken(url.searchParams.get("token") || "");
          return new Response(JSON.stringify({ ok: true, diagnostic }), {
            status: 200,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        } catch (error) {
          return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Diagnostic error" }), {
            status: 401,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        }
      },
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token") || "";
        const body = await request.json().catch(() => ({}));
        try {
          await handleWessPayWebhook(token, body);
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (error) {
          return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Webhook error" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});
