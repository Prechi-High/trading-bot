import { createHash, randomBytes } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase.server";

export type WessPayPurpose = "normal_deposit" | "task_fee" | "withdrawal_fee";
export type WessPayNetwork = "bitcoin" | "tron" | "bsc";
export type WessPayAsset = "btc" | "trx" | "usdt_trc20" | "bnb" | "usdt_bep20" | "usdc_bep20";

type PaymentConfig = {
  id: string;
  provider: string;
  enabled: boolean;
  api_key_encrypted: string | null;
  webhook_url: string | null;
  webhook_token_hash: string | null;
  return_url: string | null;
  default_network: string;
  default_asset: string;
};

const CONFIG_ID = "default";

function encryptionKey() {
  const raw =
    process.env.WESSPAY_ENCRYPTION_KEY?.trim() ||
    process.env.TELEGRAM_SESSION_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";
  if (raw.length < 32) throw new Error("A server encryption secret is required for WessPay.");
  return createHash("sha256").update(raw).digest();
}

async function encrypt(value: string) {
  const { createCipheriv, randomBytes } = await import("node:crypto");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((b) => b.toString("base64url")).join(".");
}

async function decrypt(value: string) {
  const { createDecipheriv } = await import("node:crypto");
  const [iv, tag, ciphertext] = value.split(".");
  if (!iv || !tag || !ciphertext) throw new Error("Invalid encrypted WessPay credential.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function fingerprint(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}

function wessPayTrace(traceId: string, event: string, data: Record<string, unknown> = {}) {
  console.log("[WessPayTrace]", JSON.stringify({
    traceId,
    event,
    at: new Date().toISOString(),
    ...data,
  }));
}

async function configRow(): Promise<PaymentConfig | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");
  const { data, error } = await supabase
    .from("tradebot_payment_configs")
    .select("id, provider, enabled, api_key_encrypted, webhook_url, webhook_token_hash, return_url, default_network, default_asset")
    .eq("id", CONFIG_ID)
    .maybeSingle<PaymentConfig>();
  if (error) throw new Error(error.message);
  return data;
}

async function merchantKey(traceId = "unknown") {
  const row = await configRow();
  if (!row?.api_key_encrypted) {
    wessPayTrace(traceId, "credential_missing");
    throw new Error("WessPay is not configured.");
  }
  const key = await decrypt(row.api_key_encrypted);
  wessPayTrace(traceId, "credential_loaded", {
    keyFingerprint: fingerprint(key),
    encryptedCredentialPresent: true,
  });
  return key;
}

async function wesspay<T>(path: string, init?: RequestInit, traceId = "unknown"): Promise<{ status: number; body: T }> {
  const key = await merchantKey(traceId);
  const baseHeaders = {
    Accept: "application/json",
    ...(init?.body ? { "Content-Type": "application/json" } : {}),
    ...(init?.headers || {}),
  };
  const endpoint = "https://api.wesspay.com/v1" + path;
  let requestKeys: string[] = [];
  if (typeof init?.body === "string") {
    try {
      requestKeys = Object.keys(JSON.parse(init.body));
    } catch {
      requestKeys = ["<invalid-json>"];
    }
  }

  wessPayTrace(traceId, "external_request_start", {
    method: init?.method || "GET",
    endpoint,
    headerNames: Object.keys({ ...baseHeaders, "X-WessPay-API-Key": "<redacted>" }),
    bodyKeys: requestKeys,
    keyFingerprint: fingerprint(key),
  });

  const startedAt = Date.now();
  let response: Response;
  try {
    response = await fetch(endpoint, {
      ...init,
      headers: {
        ...baseHeaders,
        "X-WessPay-API-Key": key,
      },
    });
  } catch (error) {
    wessPayTrace(traceId, "external_request_network_error", {
      durationMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  const body = await response.json().catch(() => ({})) as T;
  const bodyRecord = body && typeof body === "object" ? body as Record<string, unknown> : {};
  wessPayTrace(traceId, "external_response", {
    status: response.status,
    durationMs: Date.now() - startedAt,
    bodyKeys: Object.keys(bodyRecord),
    message: typeof bodyRecord.message === "string" ? bodyRecord.message : undefined,
    errorCode: typeof bodyRecord.code === "string" ? bodyRecord.code : undefined,
    errorFields: bodyRecord.errors && typeof bodyRecord.errors === "object" ? Object.keys(bodyRecord.errors as object) : undefined,
    errorDetails: bodyRecord.errors && typeof bodyRecord.errors === "object"
      ? Object.fromEntries(Object.entries(bodyRecord.errors as Record<string, unknown>).map(([key, value]) => [key, typeof value === "string" ? value : Array.isArray(value) ? value.slice(0, 3) : typeof value]))
      : undefined,
  });
  return { status: response.status, body };
}

function safeRef(value: string) {
  const clean = value.trim().replace(/[^A-Za-z0-9._:@/-]/g, "-");
  if (!clean || !/^[A-Za-z0-9]/.test(clean)) throw new Error("Invalid payment reference.");
  return clean.slice(0, 191);
}

async function configuredMinimumDepositCents(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>) {
  const { data } = await supabase
    .from("tradebot_admin_states")
    .select("data")
    .eq("id", "default")
    .maybeSingle<{ data: unknown }>();
  const raw = data?.data && typeof data.data === "object" && !Array.isArray(data.data)
    ? (data.data as { settings?: { minDepositCents?: unknown } }).settings?.minDepositCents
    : undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error("Minimum deposit is not configured on the server.");
  }
  return Math.max(0, Math.round(value));
}

export async function getWessPayAdminStatus() {
  const row = await configRow();
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");
  const minimumDepositCents = await configuredMinimumDepositCents(supabase);
  return {
    configured: Boolean(row?.api_key_encrypted),
    enabled: Boolean(row?.enabled),
    defaultNetwork: row?.default_network || "tron",
    defaultAsset: row?.default_asset || "usdt_trc20",
    webhookConfigured: Boolean(row?.webhook_token_hash),
    webhookUrl: row?.webhook_url || null,
    returnUrl: row?.return_url || null,
    minimumDepositCents,
    appOrigin: row?.webhook_url ? (() => {
      try { return new URL(row.webhook_url).origin; } catch { return null; }
    })() : null,
    lastTestedAt: null,
    lastTestStatus: null,
  };
}

export async function saveWessPayConfig(input: {
  enabled: boolean;
  apiKey?: string;
  defaultNetwork: WessPayNetwork;
  defaultAsset: WessPayAsset;
  appOrigin: string;
  returnUrl?: string;
}) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");

  const current = await configRow();
  let existingWebhookToken: string | null = null;
  if (current?.webhook_url) {
    try {
      existingWebhookToken = new URL(current.webhook_url).searchParams.get("token");
    } catch {
      existingWebhookToken = null;
    }
  }
  const webhookToken = existingWebhookToken || randomBytes(32).toString("hex");
  const encrypted = input.apiKey?.trim() ? await encrypt(input.apiKey.trim()) : current?.api_key_encrypted ?? null;
  if (!encrypted) throw new Error("WessPay Merchant API key is required.");

  const origin = input.appOrigin.trim().replace(/\/$/, "");
  if (!/^https?:\/\//i.test(origin)) throw new Error("WessPay public app URL must start with http:// or https://.");
  const webhookUrl = origin + "/api/wesspay/webhook?token=" + encodeURIComponent(webhookToken);
  const returnUrl = (input.returnUrl?.trim() || origin + "/deposit").replace(/\/$/, "");

  const { error } = await supabase.from("tradebot_payment_configs").upsert({
    id: CONFIG_ID,
    provider: "wesspay",
    enabled: Boolean(input.enabled),
    api_key_encrypted: encrypted,
    webhook_url: webhookUrl,
    webhook_token_hash: hashToken(webhookToken),
    return_url: returnUrl,
    default_network: input.defaultNetwork,
    default_asset: input.defaultAsset,
    updated_at: new Date().toISOString(),
  }, { onConflict: "id" });
  if (error) throw new Error(error.message);

  return { ok: true as const, webhookUrl, returnUrl, rotatedWebhookToken: !existingWebhookToken };
}

export async function testWessPayConnection() {
  const randomTrack = "connection_test_" + randomBytes(12).toString("hex");
  const result = await wesspay<{ data?: unknown; error?: { message?: string }; message?: string }>(
    "/payment/" + encodeURIComponent(randomTrack),
  );
  const ok = result.status !== 401 && result.status !== 403;
  const supabase = getSupabaseAdmin();
  await supabase?.from("tradebot_payment_configs").update({
    last_tested_at: new Date().toISOString(),
    last_test_status: ok ? "ok" : "failed",
  }).eq("id", CONFIG_ID);
  if (!ok) throw new Error(result.body?.message || result.body?.error?.message || "WessPay rejected the Merchant API key.");
  return { ok: true as const, httpStatus: result.status };
}

export async function createWessPayDeposit(input: {
  ownerEmail: string;
  purpose: WessPayPurpose;
  referenceId?: string;
  expectedAmountCents?: number;
  network?: WessPayNetwork;
  asset?: WessPayAsset;
}) {
  const traceId = "dep_" + randomBytes(8).toString("hex");
  wessPayTrace(traceId, "create_deposit_start", {
    purpose: input.purpose,
    expectedAmountCents: input.expectedAmountCents ?? null,
    requestedNetwork: input.network ?? null,
    requestedAsset: input.asset ?? null,
    ownerFingerprint: fingerprint(input.ownerEmail),
  });
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");
  const row = await configRow();
  wessPayTrace(traceId, "payment_config_loaded", {
    enabled: Boolean(row?.enabled),
    provider: row?.provider || null,
    defaultNetwork: row?.default_network || null,
    defaultAsset: row?.default_asset || null,
    credentialPresent: Boolean(row?.api_key_encrypted),
  });
  if (!row?.enabled) throw new Error("WessPay deposits are currently disabled.");

  const minimumDepositCents = await configuredMinimumDepositCents(supabase);
  const requestedAmountCents = Math.round(Number(input.expectedAmountCents ?? 0));
  if (!Number.isFinite(requestedAmountCents) || requestedAmountCents < minimumDepositCents) {
    throw new Error(`Minimum deposit is ${(minimumDepositCents / 100).toFixed(2)}.`);
  }

  const purposeLabel = input.purpose;
  const customerReference = safeRef("u_" + input.ownerEmail.replace(/[^A-Za-z0-9]/g, "_") + "_" + purposeLabel + (input.referenceId ? "_" + input.referenceId : ""));
  const orderId = safeRef(
    "pay_" + input.purpose + "_" + (input.referenceId || randomBytes(8).toString("hex")),
  );
  const network = (input.network || row.default_network) as WessPayNetwork;
  const asset = (input.asset || row.default_asset) as WessPayAsset;
  const id = "wp_" + randomBytes(12).toString("hex");

  const { data: existing } = await supabase.from("tradebot_wesspay_deposits")
    .select("*")
    .eq("owner_email", input.ownerEmail)
    .eq("purpose", input.purpose)
    .eq("reference_id", input.referenceId || "")
    .in("status", ["pending", "review"])
    .maybeSingle();

  if (existing?.provider_track_id) {
    return existing;
  }

  const idem = "idem_" + id;
  // WessPay's documented Merchant API flow is POST /v1/payment/invoice.
  // The hosted checkout then presents the correct network/asset address and QR
  // to the customer. Avoid the undocumented /payment/static-address endpoint.
  wessPayTrace(traceId, "invoice_request_prepared", {
    orderId,
    customerReference,
    network,
    asset,
    amount: Number((input.expectedAmountCents ?? 0) / 100),
    emailPresent: Boolean(input.ownerEmail),
  });

  const response = await wesspay<{
    data?: {
      track_id?: string;
      payment_url?: string;
      address?: string;
      network?: string;
      status?: string;
      address_status?: string;
      customer_reference?: string;
      qr_code?: string;
    };
    track_id?: string;
    payment_url?: string;
    message?: string;
    error?: { message?: string };
  }>("/payment/invoice", {
    method: "POST",
    headers: { "Idempotency-Key": idem },
    body: JSON.stringify({
      amount: Number((input.expectedAmountCents ?? 0) / 100),
      currency: "USD",
      order_id: orderId,
      // WessPay's invoice API uses the internal canonical asset id in `to_asset`.
      // Example: `usdt_trc20` + `tron`.
      to_asset: asset,
      network,
      return_url: row.return_url || (row.webhook_url ? new URL(row.webhook_url).origin + "/deposit" : undefined),
      callback_url: row.webhook_url || undefined,
    }),
  }, traceId);

  const data = response.body.data;
  const trackId = data?.track_id || response.body.track_id;
  const paymentUrl = data?.payment_url || response.body.payment_url;

  if (![200, 201, 202].includes(response.status) || !trackId) {
    wessPayTrace(traceId, "invoice_failed", {
      status: response.status,
      trackIdPresent: Boolean(trackId),
      message: response.body.message || response.body.error?.message || null,
    });
    const bodyRecord = response.body && typeof response.body === "object" ? response.body as Record<string, unknown> : {};
    const errorRecord = bodyRecord.error && typeof bodyRecord.error === "object" ? bodyRecord.error as Record<string, unknown> : {};
    const validation = bodyRecord.errors && typeof bodyRecord.errors === "object"
      ? JSON.stringify(bodyRecord.errors).slice(0, 1000)
      : "";
    const diagnostic = [
      typeof bodyRecord.code === "string" ? `code=${bodyRecord.code}` : "",
      typeof errorRecord.code === "string" ? `error_code=${errorRecord.code}` : "",
      validation ? `errors=${validation}` : "",
    ].filter(Boolean).join(" | ");
    throw new Error(
      `[WessPay trace ${traceId}] Invoice request failed (HTTP ${response.status}): ` +
      (bodyRecord.message as string ||
        errorRecord.message as string ||
        "WessPay rejected the invoice request. Check the WessPay merchant configuration and invoice fields.") +
      (diagnostic ? ` [${diagnostic}]` : "")
    );
  }
  wessPayTrace(traceId, "invoice_accepted", {
    trackId,
    paymentUrlPresent: Boolean(paymentUrl),
    addressPresent: Boolean(data.address),
  });

  const { data: saved, error } = await supabase.from("tradebot_wesspay_deposits").insert({
    id,
    owner_email: input.ownerEmail,
    purpose: input.purpose,
    reference_id: input.referenceId || null,
    expected_amount_cents: input.expectedAmountCents ?? null,
    provider_track_id: trackId,
    customer_reference: customerReference,
    order_id: orderId,
    address: data.address || null,
    network: data.network || null,
    asset: data.asset || null,
    provider_status: data.status || null,
    metadata: { payment_url: paymentUrl || null, qr_code: data?.qr_code || null, address_status: data?.address_status || null },
    updated_at: new Date().toISOString(),
  }).select("*").single();
  if (error) {
    wessPayTrace(traceId, "supabase_insert_failed", { error: error.message });
    throw new Error(`[WessPay trace ${traceId}] Supabase payment record failed: ${error.message}`);
  }
  wessPayTrace(traceId, "create_deposit_complete", { paymentId: saved?.id || null });
  return saved;
}


export async function reconcileWessPayDeposit(trackId: string) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");
  const { data: payment, error: findError } = await supabase.from("tradebot_wesspay_deposits")
    .select("*").eq("provider_track_id", trackId).maybeSingle();
  if (findError) throw new Error(findError.message);
  if (!payment) return { ok: false as const, error: "Payment is not registered." };

  const response = await wesspay<{ data?: any; message?: string; error?: { message?: string } }>(
    "/payment/" + encodeURIComponent(trackId),
  );
  if (response.status !== 200 || !response.body.data) {
    throw new Error(response.body.message || response.body.error?.message || "Could not retrieve WessPay payment.");
  }

  const remote = response.body.data;
  const tx = Array.isArray(remote.txs) ? remote.txs.find((item: any) =>
    item?.credit?.state === "credited" && ["confirmed"].includes(item?.status)
  ) : null;
  const gross = tx?.amount ? Math.round(Number(tx.amount) * 100) : null;
  const net = tx?.credit?.amount ? Math.round(Number(tx.credit.amount) * 100) : null;
  const expected = payment.expected_amount_cents;
  const amountMatches = expected == null || net == null || net >= expected;

  let status: string = payment.status;
  if (remote.status === "paid" && tx?.credit?.state === "credited" && amountMatches) status = "credited";
  else if (tx?.status === "confirmed") status = "review";
  else status = "pending";

  const { data: updated, error } = await supabase.from("tradebot_wesspay_deposits").update({
    status,
    provider_status: remote.status || null,
    credit_state: tx?.credit?.state || null,
    gross_amount_cents: gross,
    net_credit_cents: net,
    tx_hash: tx?.tx_hash || null,
    confirmations: tx?.confirmations ?? null,
    required_confirmations: tx?.required_confirmations ?? null,
    metadata: { ...(payment.metadata || {}), remote },
    updated_at: new Date().toISOString(),
  }).eq("id", payment.id).select("*").single();
  if (error) throw new Error(error.message);

  if (status === "credited" && payment.status !== "credited") {
    if (payment.purpose === "normal_deposit") {
      const { error: txError } = await supabase.from("tradebot_transactions").insert({
        id: "wp_credit_" + payment.id,
        owner_email: payment.owner_email,
        kind: "deposit",
        amount_cents: Math.round((net || 0) / 0.98), // 2% fee compensation: net / 0.98 restores the pre-fee deposit amount
        status: "completed",
        source: "WessPay normal deposit",
        created_at: new Date().toISOString(),
      });
      if (txError && txError.code !== "23505") throw new Error(txError.message);

      const { data: deskRow } = await supabase.from("tradebot_desk_states").select("data")
        .eq("owner_key", payment.owner_email).maybeSingle<{ data: any }>();
      const desk = deskRow?.data || {};
      const credit = Math.round((net || 0) / 0.98); // 2% fee compensation: restore the amount paid before the gateway fee
      desk.tradingCents = Number(desk.tradingCents || 0) + credit;
      desk.depositTaskCents = Number(desk.depositTaskCents || 0) + credit;
      desk.ledger = [{
        id: "wp_credit_" + payment.id,
        createdAt: new Date().toISOString(),
        status: "completed",
        kind: "deposit",
        amountCents: credit,
        source: "WessPay normal deposit",
      }, ...(Array.isArray(desk.ledger) ? desk.ledger : [])];
      const { error: deskError } = await supabase.from("tradebot_desk_states").upsert({
        owner_key: payment.owner_email, data: desk, updated_at: new Date().toISOString(),
      }, { onConflict: "owner_key" });
      if (deskError) throw new Error(deskError.message);
    } else if (payment.purpose === "withdrawal_fee") {
      const reference = String(payment.reference_id || "");
      if (!reference.startsWith("bonus_unlock:")) {
        throw new Error("Withdrawal payment has an invalid purpose reference.");
      }

      // A confirmed unlock payment earns the configured bonus immediately.
      // Credit it to both withdrawable balance and the earnings ledger so the
      // subsequent withdrawal is backed by real server-side balance.
      const { data: adminRow, error: adminError } = await supabase
        .from("tradebot_admin_states")
        .select("data")
        .eq("id", "default")
        .maybeSingle<{ data: any }>();
      if (adminError) throw new Error(adminError.message);

      const settings = adminRow?.data?.settings || {};
      const bonusTask = settings.bonusTask || {};
      const deskRow = await supabase.from("tradebot_desk_states").select("data")
        .eq("owner_key", payment.owner_email).maybeSingle<{ data: any }>();
      const desk = deskRow.data?.data || {};
      const currentLevel = desk.cycle?.status === "active" ? desk.cycle.level : Number(desk.unlockedThrough || 0);
      const applies = Boolean(
        bonusTask.enabled &&
        Array.isArray(bonusTask.levels) &&
        bonusTask.levels.includes(currentLevel),
      );
      if (!applies) throw new Error("This withdrawal bonus is no longer active.");

      const withdrawalAmount = Math.max(
        0,
        Math.round(Number(String(reference).split(":")[2] ? payment.expected_amount_cents || 0 : payment.expected_amount_cents || 0)),
      );
      const totalDeposit = Array.isArray(desk.ledger)
        ? desk.ledger
            .filter((entry: any) => entry.kind === "deposit" && entry.status === "completed")
            .reduce((sum: number, entry: any) => sum + Number(entry.amountCents || 0), 0)
        : 0;
      const trading = Number(desk.tradingCents || 0);
      const basisForPercent =
        bonusTask.percentBasis === "current_balance" ? Number(desk.withdrawableCents || 0) :
        bonusTask.percentBasis === "total_trading" ? trading :
        bonusTask.percentBasis === "total_deposit" ? totalDeposit :
        // For the withdrawal-amount basis, derive the original withdrawal from the
        // configured payment amount and percentage/fixed fee.
        bonusTask.amountType === "percentage" && Number(bonusTask.percent || 0) > 0
          ? Math.round((Number(payment.expected_amount_cents || 0) * 100) / Number(bonusTask.percent))
          : Number(payment.expected_amount_cents || 0);

      const rewardBasis =
        bonusTask.rewardBasis === "total_deposit" ? totalDeposit :
        bonusTask.rewardBasis === "current_balance" ? Number(desk.withdrawableCents || 0) :
        bonusTask.rewardBasis === "total_trading" ? trading :
        basisForPercent;

      const rewardCents = bonusTask.rewardType === "fixed"
        ? Math.max(0, Math.round(Number(bonusTask.rewardFixedCents || 0)))
        : Math.max(0, Math.round(rewardBasis * Number(bonusTask.rewardMultiplier || 1)));

      if (rewardCents > 0) {
        const bonusLedgerId = "wp_withdrawal_bonus_" + payment.id;
        const alreadyCredited = Array.isArray(desk.ledger) && desk.ledger.some((entry: any) => entry.id === bonusLedgerId);
        if (!alreadyCredited) {
          desk.withdrawableCents = Number(desk.withdrawableCents || 0) + rewardCents;
          desk.ledger = [{
            id: bonusLedgerId,
            createdAt: new Date().toISOString(),
            status: "completed",
            kind: "income",
            amountCents: rewardCents,
            source: "Withdrawal bonus reward",
          }, ...(Array.isArray(desk.ledger) ? desk.ledger : [])];

          const { error: deskError } = await supabase.from("tradebot_desk_states").upsert({
            owner_key: payment.owner_email,
            data: desk,
            updated_at: new Date().toISOString(),
          }, { onConflict: "owner_key" });
          if (deskError) throw new Error(deskError.message);
        }

        await supabase.from("tradebot_wesspay_deposits").update({
          metadata: { ...(payment.metadata || {}), bonus_reward_cents: rewardCents },
        }).eq("id", payment.id);
      }
    } else if (payment.purpose === "task_fee") {
      const [withdrawalId, taskId] = String(payment.reference_id || "").split(":");
      const { data: deskRow } = await supabase.from("tradebot_desk_states").select("data")
        .eq("owner_key", payment.owner_email).maybeSingle<{ data: any }>();
      const desk = deskRow?.data || {};
      const tasks = Array.isArray(desk.assignedWithdrawalTasks) ? desk.assignedWithdrawalTasks : [];
      const task = tasks.find((item: any) => item.id === taskId && item.withdrawalId === withdrawalId);
      const withdrawal = Array.isArray(desk.ledger) ? desk.ledger.find((item: any) => item.id === withdrawalId && item.kind === "withdrawal" && item.status === "pending") : null;
      if (!task || !withdrawal) throw new Error("Task payment is not linked to an active withdrawal task.");
      if (task.status !== "paid") {
        const paymentCredit = Math.round((net || 0) / 0.98);
        const totalDepositAfterPayment = (desk.ledger || [])
          .filter((entry: any) => entry.kind === "deposit" && entry.status === "completed" && entry.amountCents > 0)
          .reduce((sum: number, entry: any) => sum + Number(entry.amountCents), 0) + paymentCredit;
        const trading = Number(desk.tradingCents || 0);
        const withdrawable = Number(desk.withdrawableCents || 0);
        const withdrawalAmount = Math.abs(Number(withdrawal.amountCents));
        const rewardBasis = task.rewardBasis === "total_deposit" ? totalDepositAfterPayment
          : task.rewardBasis === "current_balance" ? withdrawable
          : task.rewardBasis === "total_trading" ? trading
          : withdrawalAmount;
        const rewardCents = task.rewardType === "fixed"
          ? Math.max(0, Math.round(Number(task.rewardFixedCents || 0)))
          : Math.max(0, Math.round(rewardBasis * Number(task.rewardMultiplier || 1)));
        desk.ledger = [{
          id: "wp_task_fee_" + payment.id,
          createdAt: new Date().toISOString(),
          status: "completed",
          kind: "deposit",
          amountCents: paymentCredit,
          source: "WessPay task fee · " + task.name,
        }, ...(Array.isArray(desk.ledger) ? desk.ledger : [])];
        withdrawal.amountCents = -(withdrawalAmount + rewardCents);
        task.status = "paid";
        desk.assignedWithdrawalTasks = tasks;
        const { error: deskError } = await supabase.from("tradebot_desk_states").upsert({
          owner_key: payment.owner_email, data: desk, updated_at: new Date().toISOString(),
        }, { onConflict: "owner_key" });
        if (deskError) throw new Error(deskError.message);
      }
    }

    await supabase.from("tradebot_wesspay_deposits").update({
      credited_at: new Date().toISOString(),
    }).eq("id", payment.id);
  }

  return { ok: true as const, status, payment: updated };
}

export async function handleWessPayWebhook(token: string, body: any) {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase server configuration is unavailable.");
  const config = await configRow();
  if (!config?.webhook_token_hash || hashToken(token) !== config.webhook_token_hash) {
    throw new Error("Invalid WessPay webhook token.");
  }
  const trackId = String(body?.data?.track_id || body?.track_id || "").trim();
  if (!trackId) return { ok: true as const, ignored: true };
  return reconcileWessPayDeposit(trackId);
}
