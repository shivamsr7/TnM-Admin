
import { supabase } from "@/lib/supabase";

import type {
  ReferralDashboardStats,
  ReferralProgramSettings,
  ReferralTransaction,
} from "../types/referralProgram.types";

const SETTINGS_TABLE = "referral_program_settings";
const TRANSACTIONS_TABLE = "referral_transactions";

export const referralProgramService = {
  async getSettings(): Promise<ReferralProgramSettings> {
    const { data, error } = await supabase
      .from(SETTINGS_TABLE)
      .select("*")
      .eq("id", true)
      .single();

    if (error) throw error;

    return data as ReferralProgramSettings;
  },

  async updateSettings(
    payload: Partial<ReferralProgramSettings>
  ): Promise<ReferralProgramSettings> {
    const { id, updated_at, updated_by, ...settings } = payload;

    const { data, error } = await supabase
      .from(SETTINGS_TABLE)
      .update({
        ...settings,
        updated_at: new Date().toISOString(),
      })
      .eq("id", true)
      .select("*")
      .single();

    if (error) throw error;

    return data as ReferralProgramSettings;
  },

  
async getTransactions(): Promise<ReferralTransaction[]> {
  const { data, error } = await supabase
    .from(TRANSACTIONS_TABLE)
    .select(`
      *,
      referrer:customers!referral_transactions_referrer_fkey (
        id,
        first_name,
        last_name,
        email,
        phone,
        status,
        deleted_at
      ),
      referred_customer:customers!referral_transactions_customer_fkey (
        id,
        first_name,
        last_name,
        email,
        phone,
        status,
        deleted_at
      )
    `)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data ?? []) as ReferralTransaction[];
},


  async getDashboardStats(): Promise<ReferralDashboardStats> {
    const { data, error } = await supabase
      .from(TRANSACTIONS_TABLE)
      .select("status");

    if (error) throw error;

    const rows = data ?? [];

    return {
      totalReferrals: rows.length,
      pendingReferrals: rows.filter(
        (row) => row.status === "pending"
      ).length,
      qualifiedReferrals: rows.filter(
        (row) => row.status === "qualified"
      ).length,
      rewardedReferrals: rows.filter(
        (row) =>
          row.status === "rewarded" ||
          row.status === "completed"
      ).length,
      cancelledReferrals: rows.filter(
        (row) => row.status === "cancelled"
      ).length,
    };
  },
};
