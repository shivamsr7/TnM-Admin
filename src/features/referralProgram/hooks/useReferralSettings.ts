
import { useQuery } from "@tanstack/react-query";

import { referralProgramService } from "../services/referralProgram.service";

export const REFERRAL_SETTINGS_QUERY_KEY = [
  "referral-program-settings",
];

export function useReferralSettings() {
  return useQuery({
    queryKey: REFERRAL_SETTINGS_QUERY_KEY,
    queryFn: () => referralProgramService.getSettings(),
    staleTime: 1000 * 60 * 5,
  });
}
