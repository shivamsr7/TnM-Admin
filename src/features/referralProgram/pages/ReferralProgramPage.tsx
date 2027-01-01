
import { Gift, Users } from "lucide-react";

import ReferralSettingsForm from "../components/ReferralSettingsForm";
import ReferralStats from "../components/ReferralStats";
import ReferralTransactionsTable from "../components/ReferralTransactionsTable";

export default function ReferralProgramPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Gift className="h-6 w-6" />
            Referral Programme
          </h1>

          <p className="text-sm text-muted-foreground">
            Manage referral rewards, configure programme settings
            and monitor customer referrals.
          </p>
        </div>
      </div>

      {/* Referral Statistics */}
      <ReferralStats />

      {/* Referral Settings */}
      <div>
        <div className="mb-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Users className="h-5 w-5" />
            Programme Settings
          </h2>

          <p className="text-sm text-muted-foreground">
            Configure rewards for both the referring customer
            and the newly referred customer.
          </p>
        </div>

        <ReferralSettingsForm />
      </div>

      {/* Referral Transactions */}
      <div>
        <ReferralTransactionsTable />
      </div>
    </div>
  );
}
