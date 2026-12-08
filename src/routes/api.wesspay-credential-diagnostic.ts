import { createFileRoute } from "@tanstack/react-router";
import { diagnoseWessPayCredential, testWessPayConnection } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay-credential-diagnostic")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const expected = process.env.WESSPAY_CREDENTIAL_DIAGNOSTIC_TOKEN?.trim() || "";
        const provided = new URL(request.url).searchParams.get("token")?.trim() || "";
        if (!expected || !provided || provided !== expected) {
          return new Response("Not found", { status: 404 });
        }
        try {
          const credential = await diagnoseWessPayCredential();
          const connection = await testWessPayConnection();
          return Response.json({
            ok: true,
            credential,
            connection,
          }, {
            headers: { "Cache-Control": "no-store" },
          });
        } catch (error) {
          return Response.json({
            ok: false,
            error: error instanceof Error ? error.message : "WessPay credential diagnostic failed.",
          }, {
            status: 502,
            headers: { "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
