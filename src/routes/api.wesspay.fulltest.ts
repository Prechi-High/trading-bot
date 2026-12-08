import { createFileRoute } from "@tanstack/react-router";
import { createWessPayDeposit } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay/fulltest")({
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
          const payment = await createWessPayDeposit({
            ownerEmail: "wesspay-lab-" + Date.now() + "@allyinvest.local",
            purpose: "normal_deposit",
            referenceId: "fullflow",
            expectedAmountCents: 1000,
          });
          return new Response(JSON.stringify({
            ok: true,
            payment: {
              id: payment.id,
              provider_track_id: payment.provider_track_id,
              order_id: payment.order_id,
              network: payment.network,
              asset: payment.asset,
              metadata: payment.metadata,
            },
          }), {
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
