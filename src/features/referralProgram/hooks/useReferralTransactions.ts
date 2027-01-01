
import { useQuery } from "@tanstack/react-query";

import { referralProgramService } from "../services/referralProgram.service";

export const REFERRAL_TRANSACTIONS_QUERY_KEY = [
  "referral-program-transactions",
];

export function useReferralTransactions() {
  return useQuery({
    queryKey: REFERRAL_TRANSACTIONS_QUERY_KEY,
    queryFn: () => referralProgramService.getTransactions(),
    staleTime: 1000 * 60,
  });
}
