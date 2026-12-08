import { createFileRoute } from "@tanstack/react-router";
import { runWessPayInvoiceLab } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay/lab")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const expected = process.env.WESSPAY_LAB_TOKEN?.trim() || "";
        const supplied = request.headers.get("x-wesspay-lab-token") || new URL(request.url).searchParams.get("token") || "";
        if (!expected || supplied !== expected) {
          return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }
        try {
          const results = await runWessPayInvoiceLab();
          return new Response(JSON.stringify({ ok: true, results }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        } catch (error) {
          return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});
