import { createFileRoute } from "@tanstack/react-router";
import { testWessPayConnection } from "@/lib/tradebot/wesspay";

export const Route = createFileRoute("/api/wesspay-diagnostic")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const result = await testWessPayConnection();
          return Response.json({ ok: true, result });
        } catch (error) {
          return Response.json(
            { ok: false, error: error instanceof Error ? error.message : "WessPay diagnostic failed." },
            { status: 502 },
          );
        }
      },
    },
  },
});
