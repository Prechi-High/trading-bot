import { createServerFn } from "@tanstack/react-start";
import { timingSafeEqual } from "node:crypto";
import { resolveTelegramOwnerKey } from "@/lib/telegram-session";
import {
  createWessPayDeposit,
  getWessPayAdminStatus,
  reconcileWessPayDeposit,
  saveWessPayConfig,
  testWessPayConnection,
  type WessPayAsset,
  type WessPayNetwork,
  type WessPayPurpose,
} from "./wesspay";

function wessPayAdminAuthorization(password: string): "ok" | "not_configured" | "invalid" {
  const expected =
    process.env.WESSPAY_ADMIN_PASSWORD?.trim() ||
    process.env.ADMIN_DELETE_PASSWORD?.trim() ||
    "";
  if (!expected) return "not_configured";
  if (password.length !== expected.length) return "invalid";
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length > 0 && timingSafeEqual(a, b) ? "ok" : "invalid";
}

export const getWessPayStatusFn = createServerFn({ method: "GET" }).handler(async () => getWessPayAdminStatus());

export const saveWessPayConfigFn = createServerFn({ method: "POST" })
  .validator((input: { adminPassword: string; enabled: boolean; apiKey: string; defaultNetwork: WessPayNetwork; defaultAsset: WessPayAsset; appOrigin: string; returnUrl?: string }) => input)
  .handler(async ({ data }) => {
    const authorization = wessPayAdminAuthorization(data.adminPassword);
    if (authorization === "not_configured") {
      return { ok: false as const, error: "WessPay authorization is not configured on the server. Set WESSPAY_ADMIN_PASSWORD (recommended) or ADMIN_DELETE_PASSWORD in Vercel Production." };
    }
    if (authorization !== "ok") {
      return { ok: false as const, error: "Wrong admin authorization password. This is the server-side WessPay configuration password, not your WessPay dashboard password." };
    }
    try {
      return await saveWessPayConfig(data);
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Could not save WessPay settings." };
    }
  });

export const testWessPayConnectionFn = createServerFn({ method: "POST" })
  .validator((input: { adminPassword: string }) => input)
  .handler(async ({ data }) => {
    const authorization = wessPayAdminAuthorization(data.adminPassword);
    if (authorization === "not_configured") {
      return { ok: false as const, error: "WessPay authorization is not configured on the server. Set WESSPAY_ADMIN_PASSWORD (recommended) or ADMIN_DELETE_PASSWORD in Vercel Production." };
    }
    if (authorization !== "ok") {
      return { ok: false as const, error: "Wrong admin authorization password. This is the server-side WessPay configuration password, not your WessPay dashboard password." };
    }
    try {
      return await testWessPayConnection();
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "WessPay connection test failed." };
    }
  });

export const createWessPayDepositFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; purpose: WessPayPurpose; referenceId?: string; expectedAmountCents?: number; network?: WessPayNetwork; asset?: WessPayAsset }) => input)
  .handler(async ({ data }) => {
    const traceId = "server_" + Math.random().toString(16).slice(2, 10);
    console.log("[WessPayTrace]", JSON.stringify({
      traceId,
      event: "server_fn_create_start",
      at: new Date().toISOString(),
      ownerKeyPresent: Boolean(data.ownerKey),
      purpose: data.purpose,
      expectedAmountCents: data.expectedAmountCents ?? null,
    }));
    const owner = await resolveTelegramOwnerKey(data.ownerKey);
    console.log("[WessPayTrace]", JSON.stringify({
      traceId,
      event: "telegram_owner_resolution",
      at: new Date().toISOString(),
      resolved: Boolean(owner),
    }));
    if (!owner) return { ok: false as const, error: "Account required." };
    try {
      const payment = await createWessPayDeposit({ ...data, ownerEmail: owner });
      console.log("[WessPayTrace]", JSON.stringify({
        traceId,
        event: "server_fn_create_complete",
        at: new Date().toISOString(),
        paymentId: payment?.id || null,
        providerTrackIdPresent: Boolean(payment?.provider_track_id),
      }));
      return { ok: true as const, payment };
    } catch (error) {
      console.error("[WessPayTrace]", JSON.stringify({
        traceId,
        event: "server_fn_create_error",
        at: new Date().toISOString(),
        error: error instanceof Error ? error.message : String(error),
      }));
      return { ok: false as const, error: error instanceof Error ? error.message : "Could not create payment." };
    }
  });

export const reconcileWessPayDepositFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; trackId: string }) => input)
  .handler(async ({ data }) => {
    const owner = await resolveTelegramOwnerKey(data.ownerKey);
    if (!owner) return { ok: false as const, error: "Account required." };
    try {
      const result = await reconcileWessPayDeposit(data.trackId);
      if (!result.ok || result.payment.owner_email !== owner) return { ok: false as const, error: "Payment does not belong to this account." };
      return result;
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Could not refresh payment." };
    }
  });
