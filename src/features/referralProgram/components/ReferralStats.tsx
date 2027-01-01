
import {
  Users,
  Clock,
  CheckCircle2,
  Gift,
} from "lucide-react";

import StatsCard from "@/components/dashboard/StatsCard";

import { useReferralDashboardStats } from "../hooks/useReferralDashboardStats";

import LoadingSpinner from "@/shared/components/LoadingSpinner";

export default function ReferralStats() {
  const { data, isLoading, isError } =
    useReferralDashboardStats();

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Unable to load referral statistics.
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatsCard
        title="Total Referrals"
        value={data.totalReferrals}
        icon={Users}
        iconBgColor="bg-blue-100"
      />

      <StatsCard
        title="Pending Referrals"
        value={data.pendingReferrals}
        icon={Clock}
        iconBgColor="bg-yellow-100"
      />

      <StatsCard
        title="Qualified Referrals"
        value={data.qualifiedReferrals}
        icon={CheckCircle2}
        iconBgColor="bg-purple-100"
      />

      <StatsCard
        title="Rewarded Referrals"
        value={data.rewardedReferrals}
        icon={Gift}
        iconBgColor="bg-green-100"
      />
    </div>
  );
}
