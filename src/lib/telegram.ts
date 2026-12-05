import { createServerFn } from "@tanstack/react-start";

/**
 * Client-safe RPC facade for Telegram server functionality.
 *
 * The implementation lives in telegram.server.ts. It is loaded only inside
 * server-function handlers so TanStack Start never attempts to put the
 * server-only module in the browser bundle.
 */
export const getTelegramPlatformStatusFn = createServerFn({ method: "GET" })
  .handler(async () => {
    const { getTelegramPlatformStatusFn: impl } = await import("./telegram.server");
    return impl();
  });

export const saveTelegramPlatformConfigFn = createServerFn({ method: "POST" })
  .validator((input: {
    webAccessEnabled: boolean;
    miniAppUrl: string;
    menuButtonText: string;
    botToken?: string;
  }) => input)
  .handler(async ({ data }) => {
    const { saveTelegramPlatformConfigFn: impl } = await import("./telegram.server");
    return impl({ data });
  });

export const activateTelegramMiniAppFn = createServerFn({ method: "POST" })
  .validator((input: { miniAppUrl: string; menuButtonText: string }) => input)
  .handler(async ({ data }) => {
    const { activateTelegramMiniAppFn: impl } = await import("./telegram.server");
    return impl({ data });
  });

export const bootstrapTelegramFn = createServerFn({ method: "POST" })
  .validator((input: { initData: string }) => input)
  .handler(async ({ data }) => {
    const { bootstrapTelegramFn: impl } = await import("./telegram.server");
    return impl({ data });
  });
