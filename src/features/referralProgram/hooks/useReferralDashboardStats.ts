
import { useQuery } from "@tanstack/react-query";

import { referralProgramService } from "../services/referralProgram.service";

export const REFERRAL_STATS_QUERY_KEY = [
  "referral-program-stats",
];

export function useReferralDashboardStats() {
  return useQuery({
    queryKey: REFERRAL_STATS_QUERY_KEY,
    queryFn: () => referralProgramService.getDashboardStats(),
    staleTime: 1000 * 60,
  });
}
