import { createFileRoute } from "@tanstack/react-router";
import { getWessPayCredentialDiagnostic, repairWessPayCredentialFromTemporaryEnv, testWessPayConnection } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay/credential-check")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const token = url.searchParams.get("token") || "";
        if (!token || token !== process.env.WESSPAY_DIAGNOSTIC_TOKEN) {
          return new Response(JSON.stringify({ ok: false, error: "Not found" }), {
            status: 404,
            headers: { "content-type": "application/json" },
          });
        }
        try {
          if (url.searchParams.get("test") === "1") {
            const result = await testWessPayConnection();
            return new Response(JSON.stringify({ ok: true, test: result }), {
              status: 200,
              headers: { "content-type": "application/json", "cache-control": "no-store" },
            });
          }
          if (url.searchParams.get("repair") === "1") {
            const repair = await repairWessPayCredentialFromTemporaryEnv();
            return new Response(JSON.stringify({ ok: true, repair: { ...repair, fingerprint: undefined } }), {
              status: 200,
              headers: { "content-type": "application/json", "cache-control": "no-store" },
            });
          }
          const diagnostic = await getWessPayCredentialDiagnostic();
          return new Response(JSON.stringify({ ok: true, diagnostic }), {
            status: 200,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        } catch (error) {
          return new Response(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : "Diagnostic failed" }), {
            status: 500,
            headers: { "content-type": "application/json", "cache-control": "no-store" },
          });
        }
      },
    },
  },
});
