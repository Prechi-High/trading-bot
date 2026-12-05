import { timingSafeEqual } from "node:crypto";
import { createServerFn } from "@tanstack/react-start";
import { getSupabaseAdmin } from "@/lib/supabase.server";

function validDeletePassword(candidate: string) {
  const expected = process.env.ADMIN_DELETE_PASSWORD?.trim() || "";
  if (expected.length < 24 || !candidate) return false;
  const left = Buffer.from(candidate);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export const deleteTradebotUserFn = createServerFn({ method: "POST" })
  .validator((input: { email: string; confirmation: string; adminDeletePassword: string }) => input)
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const email = data.email.trim().toLowerCase();
    if (!email || !email.includes("@") || data.confirmation !== email) {
      return { ok: false, error: "The user confirmation did not match." };
    }
    if (!validDeletePassword(data.adminDeletePassword)) {
      return {
        ok: false,
        error: process.env.ADMIN_DELETE_PASSWORD
          ? "Deletion authorization failed."
          : "User deletion is locked. Add ADMIN_DELETE_PASSWORD in Vercel (use at least 24 characters) before deleting accounts.",
      };
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) return { ok: false, error: "The database is unavailable." };

    // Read desk snapshots first so referrals embedded in other members' desks
    // can be cleaned as well as the normalized referral rows.
    const { data: desks, error: deskReadError } = await supabase
      .from("tradebot_desk_states")
      .select("owner_key, data");
    if (deskReadError) return { ok: false, error: "Could not inspect related account records." };

    for (const row of desks ?? []) {
      if (row.owner_key === email || !row.data || typeof row.data !== "object") continue;
      const desk = row.data as Record<string, unknown>;
      if (!Array.isArray(desk.referrals)) continue;
      const referrals = desk.referrals.filter((item) => {
        if (!item || typeof item !== "object") return true;
        const referral = item as Record<string, unknown>;
        return String(referral.email || "").trim().toLowerCase() !== email;
      });
      if (referrals.length !== desk.referrals.length) {
        const { error } = await supabase
          .from("tradebot_desk_states")
          .update({ data: { ...desk, referrals }, updated_at: new Date().toISOString() })
          .eq("owner_key", row.owner_key);
        if (error) return { ok: false, error: "Could not clean referral history. No account deletion was attempted." };
      }
    }

    const operations = [
      () => supabase.from("tradebot_transactions").delete().eq("owner_email", email),
      () => supabase.from("tradebot_referrals").delete().eq("referrer_email", email),
      () => supabase.from("tradebot_referrals").delete().eq("referred_email", email),
      () => supabase.from("tradebot_telegram_users").delete().eq("account_email", email),
      () => supabase.from("tradebot_desk_states").delete().eq("owner_key", email),
      () => supabase.from("tradebot_support_tickets").delete().eq("email", email),
      () => supabase.from("tradebot_accounts").delete().eq("email", email),
    ];

    for (const operation of operations) {
      const { error } = await operation();
      if (error && !["42P01", "PGRST205"].includes(error.code || "")) {
        return { ok: false, error: "Deletion stopped because a related database record could not be removed: " + error.message };
      }
    }

    return { ok: true };
  });
