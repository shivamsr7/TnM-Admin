
export type ReferralRewardType = "reward_points" | "wallet";

export type ReferralStatus =
  | "pending"
  | "qualified"
  | "rewarded"
  | "completed"
  | "cancelled";

export interface ReferralProgramSettings {
  id: boolean;
  enabled: boolean;

  referrer_reward_enabled: boolean;
  referrer_reward_type: ReferralRewardType;
  referrer_reward_amount: number;

  referred_reward_enabled: boolean;
  referred_reward_type: ReferralRewardType;
  referred_reward_amount: number;

  minimum_order_amount: number;

  updated_at: string;
  updated_by: string | null;
}

export interface ReferralCustomer {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  status: string;
  deleted_at: string | null;
}

export interface ReferralTransaction {
  id: string;
  referrer_id: string;
  referred_customer_id: string;
  order_id: string | null;
  status: ReferralStatus;

  referrer_reward_enabled: boolean;
  referrer_reward_type: ReferralRewardType;
  referrer_reward_amount: number;

  referred_reward_enabled: boolean;
  referred_reward_type: ReferralRewardType;
  referred_reward_amount: number;

  minimum_order_amount: number;
  qualifying_order_amount: number | null;

  reward_points: number;
  qualified_at: string | null;
  rewarded_at: string | null;
  completed_at: string | null;
  created_at: string;

  referrer?: ReferralCustomer | null;
  referred_customer?: ReferralCustomer | null;
}

export interface ReferralDashboardStats {
  totalReferrals: number;
  pendingReferrals: number;
  qualifiedReferrals: number;
  rewardedReferrals: number;
  cancelledReferrals: number;
}
