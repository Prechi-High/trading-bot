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

function adminAuthorized(password: string) {
  const expected = process.env.ADMIN_DELETE_PASSWORD?.trim() || "";
  if (!expected || password.length !== expected.length) return false;
  const a = Buffer.from(password);
  const b = Buffer.from(expected);
  return a.length > 0 && timingSafeEqual(a, b);
}

export const getWessPayStatusFn = createServerFn({ method: "GET" }).handler(async () => getWessPayAdminStatus());

export const saveWessPayConfigFn = createServerFn({ method: "POST" })
  .validator((input: { adminPassword: string; enabled: boolean; apiKey: string; defaultNetwork: WessPayNetwork; defaultAsset: WessPayAsset; appOrigin: string }) => input)
  .handler(async ({ data }) => {
    if (!adminAuthorized(data.adminPassword)) return { ok: false as const, error: "Configuration authorization failed." };
    try {
      return await saveWessPayConfig(data);
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "Could not save WessPay settings." };
    }
  });

export const testWessPayConnectionFn = createServerFn({ method: "POST" })
  .validator((input: { adminPassword: string }) => input)
  .handler(async ({ data }) => {
    if (!adminAuthorized(data.adminPassword)) return { ok: false as const, error: "Configuration authorization failed." };
    try {
      return await testWessPayConnection();
    } catch (error) {
      return { ok: false as const, error: error instanceof Error ? error.message : "WessPay connection test failed." };
    }
  });

export const createWessPayDepositFn = createServerFn({ method: "POST" })
  .validator((input: { ownerKey: string; purpose: WessPayPurpose; referenceId?: string; expectedAmountCents?: number; network?: WessPayNetwork; asset?: WessPayAsset }) => input)
  .handler(async ({ data }) => {
    const owner = await resolveTelegramOwnerKey(data.ownerKey);
    if (!owner) return { ok: false as const, error: "Account required." };
    try {
      const payment = await createWessPayDeposit({ ...data, ownerEmail: owner });
      return { ok: true as const, payment };
    } catch (error) {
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
