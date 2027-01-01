
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { toast } from "sonner";

import { referralProgramService } from "../services/referralProgram.service";
import type { ReferralProgramSettings } from "../types/referralProgram.types";

import {
  REFERRAL_SETTINGS_QUERY_KEY,
} from "./useReferralSettings";

export function useUpdateReferralSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      payload: Partial<ReferralProgramSettings>
    ) => referralProgramService.updateSettings(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: REFERRAL_SETTINGS_QUERY_KEY,
      });

      toast.success(
        "Referral programme settings updated successfully."
      );
    },

    onError: (error: Error) => {
      toast.error(error.message);
    },
  });
}
