
import { useEffect } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

import { useReferralSettings } from "../hooks/useReferralSettings";
import { useUpdateReferralSettings } from "../hooks/useUpdateReferralSettings";

import type {
  ReferralProgramSettings,
  ReferralRewardType,
} from "../types/referralProgram.types";

const defaultValues: ReferralProgramSettings = {
  id: true,
  enabled: true,

  referrer_reward_enabled: true,
  referrer_reward_type: "reward_points",
  referrer_reward_amount: 500,

  referred_reward_enabled: true,
  referred_reward_type: "reward_points",
  referred_reward_amount: 250,

  minimum_order_amount: 0,

  updated_at: "",
  updated_by: null,
};

interface RewardSectionProps {
  title: string;
  description: string;
  enabled: boolean;
  rewardType: ReferralRewardType;
  amount: number;
  onEnabledChange: (value: boolean) => void;
  onRewardTypeChange: (value: ReferralRewardType) => void;
  onAmountChange: (value: number) => void;
}

function RewardSection({
  title,
  description,
  enabled,
  rewardType,
  amount,
  onEnabledChange,
  onRewardTypeChange,
  onAmountChange,
}: RewardSectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription className="mt-1">
              {description}
            </CardDescription>
          </div>

          <Switch
            checked={enabled}
            onCheckedChange={onEnabledChange}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Reward Type</Label>

            <select
              value={rewardType}
              onChange={(event) =>
                onRewardTypeChange(
                  event.target.value as ReferralRewardType
                )
              }
              disabled={!enabled}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="reward_points">
                Reward Points
              </option>
              <option value="wallet">
                T&M Wallet Cashback
              </option>
            </select>
          </div>

          <div className="space-y-2">
            <Label>
              Reward Amount
              {rewardType === "wallet" ? " (₹)" : " (Points)"}
            </Label>

            <Input
              type="number"
              min={0}
              step={rewardType === "wallet" ? "0.01" : "1"}
              value={amount}
              onChange={(event) =>
                onAmountChange(Number(event.target.value))
              }
              disabled={!enabled}
              placeholder="Enter reward amount"
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {rewardType === "wallet"
            ? "The amount will be credited to the customer's standard T&M Wallet."
            : "The amount will be credited to the customer's Reward Points balance."}
        </p>
      </CardContent>
    </Card>
  );
}

export default function ReferralSettingsForm() {
  const { data, isLoading, isError, error } = useReferralSettings();

  const updateSettings = useUpdateReferralSettings();

  const {
    watch,
    setValue,
    handleSubmit,
    reset,
  } = useForm<ReferralProgramSettings>({
    defaultValues,
  });

  useEffect(() => {
    if (data) {
      reset(data);
    }
  }, [data, reset]);

  const values = watch();

  const onSubmit = handleSubmit((formValues) => {
    if (
      formValues.referrer_reward_amount < 0 ||
      formValues.referred_reward_amount < 0 ||
      formValues.minimum_order_amount < 0
    ) {
      return;
    }

    if (
      formValues.referrer_reward_enabled &&
      formValues.referrer_reward_type === "reward_points" &&
      !Number.isInteger(formValues.referrer_reward_amount)
    ) {
      return;
    }

    if (
      formValues.referred_reward_enabled &&
      formValues.referred_reward_type === "reward_points" &&
      !Number.isInteger(formValues.referred_reward_amount)
    ) {
      return;
    }

    updateSettings.mutate({
      enabled: formValues.enabled,

      referrer_reward_enabled:
        formValues.referrer_reward_enabled,
      referrer_reward_type:
        formValues.referrer_reward_type,
      referrer_reward_amount:
        formValues.referrer_reward_amount,

      referred_reward_enabled:
        formValues.referred_reward_enabled,
      referred_reward_type:
        formValues.referred_reward_type,
      referred_reward_amount:
        formValues.referred_reward_amount,

      minimum_order_amount:
        formValues.minimum_order_amount,
    });
  });

  if (isLoading) {
    return (
      <div className="flex h-40 items-center justify-center">
        Loading referral settings...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        Failed to load referral settings: {error.message}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-lg border p-4 text-sm text-muted-foreground">
        Referral settings were not found.
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Programme status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle>Referral Programme</CardTitle>
              <CardDescription className="mt-1">
                Enable or disable the referral programme for customers.
              </CardDescription>
            </div>

            <Switch
              checked={values.enabled}
              onCheckedChange={(checked) =>
                setValue("enabled", checked, {
                  shouldDirty: true,
                })
              }
            />
          </div>
        </CardHeader>

        <CardContent>
          <div
            className={`rounded-lg p-3 text-sm ${
              values.enabled
                ? "bg-green-50 text-green-700"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {values.enabled
              ? "Referral programme is enabled."
              : "Referral programme is currently disabled."}
          </div>
        </CardContent>
      </Card>

      {/* Referrer reward */}
      <RewardSection
        title="Referrer Reward"
        description="Reward given to the existing customer who refers someone."
        enabled={values.referrer_reward_enabled}
        rewardType={values.referrer_reward_type}
        amount={values.referrer_reward_amount}
        onEnabledChange={(checked) =>
          setValue("referrer_reward_enabled", checked, {
            shouldDirty: true,
          })
        }
        onRewardTypeChange={(value) =>
          setValue("referrer_reward_type", value, {
            shouldDirty: true,
          })
        }
        onAmountChange={(value) =>
          setValue("referrer_reward_amount", value, {
            shouldDirty: true,
          })
        }
      />

      {/* Referred customer reward */}
      <RewardSection
        title="Referred Customer Reward"
        description="Welcome reward given to the new customer using a referral code."
        enabled={values.referred_reward_enabled}
        rewardType={values.referred_reward_type}
        amount={values.referred_reward_amount}
        onEnabledChange={(checked) =>
          setValue("referred_reward_enabled", checked, {
            shouldDirty: true,
          })
        }
        onRewardTypeChange={(value) =>
          setValue("referred_reward_type", value, {
            shouldDirty: true,
          })
        }
        onAmountChange={(value) =>
          setValue("referred_reward_amount", value, {
            shouldDirty: true,
          })
        }
      />

      {/* Qualification settings */}
      <Card>
        <CardHeader>
          <CardTitle>Qualification Settings</CardTitle>
          <CardDescription>
            Configure the minimum order subtotal required for a successful referral.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2">
          <Label htmlFor="minimum_order_amount">
            Minimum Qualifying Order Amount (₹)
          </Label>

          <Input
            id="minimum_order_amount"
            type="number"
            min={0}
            step="0.01"
            value={values.minimum_order_amount}
            onChange={(event) =>
              setValue(
                "minimum_order_amount",
                Number(event.target.value),
                { shouldDirty: true }
              )
            }
          />

          <p className="text-xs text-muted-foreground">
            Based on product subtotal, excluding delivery charges.
            The referral qualifies when the customer's first eligible
            order reaches Delivered.
          </p>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={updateSettings.isPending}
        >
          {updateSettings.isPending
            ? "Saving..."
            : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
