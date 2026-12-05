import { createFileRoute } from "@tanstack/react-router";
import { handleWessPayWebhook } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay/webhook")({
  server: {
    handlers: {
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
