
import { Gift, Users } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";

import { useReferralTransactions } from "../hooks/useReferralTransactions";

import type {
  ReferralRewardType,
  ReferralStatus,
  ReferralTransaction,
} from "../types/referralProgram.types";

function getCustomerName(
  customer: ReferralTransaction["referrer"]
) {
  if (!customer) return "Unknown Customer";

  const name = [
    customer.first_name,
    customer.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return name || customer.email || customer.phone || "Unknown Customer";
}

function getRewardLabel(
  enabled: boolean,
  type: ReferralRewardType,
  amount: number
) {
  if (!enabled) return "Disabled";

  if (type === "wallet") {
    return `₹${Number(amount).toLocaleString("en-IN")} Wallet`;
  }

  return `${Number(amount).toLocaleString("en-IN")} Points`;
}

function formatDate(date: string | null) {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "—";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: ReferralStatus }) {
  const statusConfig: Record<
    ReferralStatus,
    { label: string; className: string }
  > = {
    pending: {
      label: "Pending",
      className: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
    },
    qualified: {
      label: "Qualified",
      className: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    },
    rewarded: {
      label: "Rewarded",
      className: "bg-green-100 text-green-800 hover:bg-green-100",
    },
    completed: {
      label: "Completed",
      className: "bg-green-100 text-green-800 hover:bg-green-100",
    },
    cancelled: {
      label: "Cancelled",
      className: "bg-red-100 text-red-800 hover:bg-red-100",
    },
  };

  const config = statusConfig[status];

  return (
    <Badge className={config.className}>
      {config.label}
    </Badge>
  );
}

export default function ReferralTransactionsTable() {
  const { data, isLoading, isError } = useReferralTransactions();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="h-7 w-7 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <span className="ml-3 text-sm text-muted-foreground">
            Loading referral transactions...
          </span>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-red-500">
          Failed to load referral transactions. Please try again.
        </CardContent>
      </Card>
    );
  }

  const referrals = data ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Referral Transactions
        </CardTitle>
      </CardHeader>

      <CardContent>
        {referrals.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Gift className="mb-3 h-10 w-10 text-muted-foreground" />

            <h3 className="font-semibold">
              No referrals yet
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Referral transactions will appear here once customers start referring others.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1100px] text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="p-3 font-medium">Referrer</th>
                  <th className="p-3 font-medium">Referred Customer</th>
                  <th className="p-3 font-medium">Referrer Reward</th>
                  <th className="p-3 font-medium">Customer Reward</th>
                  <th className="p-3 font-medium">Order Subtotal</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Referral Date</th>
                  <th className="p-3 font-medium">Rewarded Date</th>
                </tr>
              </thead>

              <tbody>
                {referrals.map((referral) => (
                  <tr
                    key={referral.id}
                    className="border-b last:border-0 hover:bg-muted/30"
                  >
                    <td className="p-3">
                      <div className="font-medium">
                        {getCustomerName(referral.referrer)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {referral.referrer?.email || "—"}
                      </div>
                    </td>

                    <td className="p-3">
                      <div className="font-medium">
                        {getCustomerName(referral.referred_customer)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {referral.referred_customer?.email || "—"}
                      </div>
                    </td>

                    <td className="p-3">
                      {getRewardLabel(
                        referral.referrer_reward_enabled,
                        referral.referrer_reward_type,
                        referral.referrer_reward_amount
                      )}
                    </td>

                    <td className="p-3">
                      {getRewardLabel(
                        referral.referred_reward_enabled,
                        referral.referred_reward_type,
                        referral.referred_reward_amount
                      )}
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      {referral.qualifying_order_amount !== null
                        ? `₹${Number(
                            referral.qualifying_order_amount
                          ).toLocaleString("en-IN")}`
                        : "—"}
                    </td>

                    <td className="p-3">
                      <StatusBadge status={referral.status} />
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      {formatDate(referral.created_at)}
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      {formatDate(referral.rewarded_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
