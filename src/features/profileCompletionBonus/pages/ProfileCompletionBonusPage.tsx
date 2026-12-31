
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Gift,
  RefreshCcw,
  Save,
  Search,
  Users,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type BonusSettings = {
  enabled: boolean;
  reward_amount_paise: number;
  reward_expiry_months: number;
  updated_at?: string | null;
};

type BonusCustomer = {
  customer_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  amount_paise: number;
  credited_at: string;
  expires_at: string | null;
};

function formatCurrency(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(paise || 0) / 100);
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export default function ProfileCompletionBonusPage() {
  const [settings, setSettings] = useState<BonusSettings>({
    enabled: true,
    reward_amount_paise: 500,
    reward_expiry_months: 3,
  });

  const [amount, setAmount] = useState("5");
  const [expiry, setExpiry] = useState("3");

  const [customers, setCustomers] = useState<BonusCustomer[]>([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [settingsResult, customersResult] = await Promise.all([
        supabase.rpc("admin_get_profile_completion_bonus_settings"),
        supabase.rpc("admin_get_profile_completion_bonus_customers"),
      ]);

      if (settingsResult.error) throw settingsResult.error;
      if (customersResult.error) throw customersResult.error;

      const currentSettings = settingsResult.data?.[0] ?? settingsResult.data;

      if (currentSettings) {
        setSettings(currentSettings);
        setAmount(
          (Number(currentSettings.reward_amount_paise) / 100).toString()
        );
        setExpiry(
          Number(currentSettings.reward_expiry_months).toString()
        );
      }

      setCustomers(customersResult.data ?? []);
    } catch (err) {
      console.error("Profile bonus load error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load profile completion bonus data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async () => {
    setError("");
    setSuccess("");

    const amountValue = Number(amount);
    const expiryValue = Number(expiry);

    if (!Number.isFinite(amountValue) || amountValue < 0) {
      setError("Please enter a valid reward amount.");
      return;
    }

    if (!Number.isFinite(expiryValue) || !Number.isInteger(expiryValue)) {
      setError("Expiry must be a whole number of months.");
      return;
    }

    if (expiryValue < 1 || expiryValue > 36) {
      setError("Expiry must be between 1 and 36 months.");
      return;
    }

    if (amountValue > 1000000) {
      setError("Reward amount is too large.");
      return;
    }

    setSaving(true);

    try {
      const amountPaise = Math.round(amountValue * 100);

      const { error: saveError } = await supabase.rpc(
        "admin_update_profile_completion_bonus_settings",
        {
          p_enabled: settings.enabled,
          p_reward_amount_paise: amountPaise,
          p_reward_expiry_months: expiryValue,
        }
      );

      if (saveError) throw saveError;

      setSuccess("Profile completion bonus settings saved successfully.");
      await loadData();
    } catch (err) {
      console.error("Profile bonus save error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save settings."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) => {
      const name = `${customer.first_name ?? ""} ${
        customer.last_name ?? ""
      }`.toLowerCase();

      return (
        name.includes(query) ||
        (customer.email ?? "").toLowerCase().includes(query) ||
        (customer.phone ?? "").toLowerCase().includes(query)
      );
    });
  }, [customers, search]);

  const totalCreditedPaise = customers.reduce(
    (total, customer) => total + Number(customer.amount_paise || 0),
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="animate-spin text-slate-500" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Gift size={21} />
            </div>

            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                Profile Completion Bonus
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Manage rewards for customers completing their profiles.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCcw size={15} />
          Refresh
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                Customers Rewarded
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                {customers.length}
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users size={21} />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">
                Total Bonus Credited
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">
                {formatCurrency(totalCreditedPaise)}
              </h2>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Gift size={21} />
            </div>
          </div>
        </div>
      </div>

      {/* Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <h2 className="font-semibold text-slate-900">
            Bonus Configuration
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Control the reward customers receive after completing Email and DOB.
          </p>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          {/* Enable Toggle */}
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-medium text-slate-900">
                Profile Completion Bonus
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Allow eligible customers to receive the wallet bonus.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.enabled}
              onClick={() =>
                setSettings((current) => ({
                  ...current,
                  enabled: !current.enabled,
                }))
              }
              className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                settings.enabled ? "bg-emerald-500" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                  settings.enabled ? "left-6" : "left-1"
                }`}
              />
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Reward Amount (₹)
              </label>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500">
                  ₹
                </span>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-8 pr-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <p className="mt-1.5 text-xs text-slate-500">
                Current default reward: ₹5
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Reward Expiry (Months)
              </label>

              <input
                type="number"
                min="1"
                max="36"
                step="1"
                value={expiry}
                onChange={(event) => setExpiry(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />

              <p className="mt-1.5 text-xs text-slate-500">
                Allowed duration: 1 to 36 months.
              </p>
            </div>
          </div>

          {/* Preview */}
          <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-4">
            <div className="flex items-start gap-3">
              <Gift className="mt-0.5 text-violet-600" size={19} />
              <div>
                <p className="text-sm font-semibold text-violet-900">
                  Customer Reward Preview
                </p>
                <p className="mt-1 text-sm text-violet-800">
                  Eligible customers will receive{" "}
                  <strong>₹{Number(amount || 0).toFixed(2)}</strong> in their
                  T&M Wallet, valid for{" "}
                  <strong>{expiry || 0} months</strong>.
                </p>
                <p className="mt-1 text-xs text-violet-700">
                  Status: {settings.enabled ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>
      </section>

      {/* Customer History */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="font-semibold text-slate-900">
              Bonus Reward History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Customers who have received the profile completion bonus.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email or phone..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Contact</th>
                <th className="px-5 py-3 font-semibold">Bonus</th>
                <th className="px-5 py-3 font-semibold">Reward Date</th>
                <th className="px-5 py-3 font-semibold">Expiry Date</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.map((customer) => {
                const expired =
                  customer.expires_at !== null &&
                  new Date(customer.expires_at).getTime() < Date.now();

                return (
                  <tr
                    key={`${customer.customer_id}-${customer.credited_at}`}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">
                        {[customer.first_name, customer.last_name]
                          .filter(Boolean)
                          .join(" ") || "Customer"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {customer.customer_id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-700">
                        {customer.email || "—"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {customer.phone || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-emerald-700">
                      {formatCurrency(customer.amount_paise)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays size={15} className="text-slate-400" />
                        {formatDate(customer.credited_at)}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(customer.expires_at)}
                    </td>

                    <td className="px-5 py-4">
                      {expired ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                          <Clock3 size={13} />
                          Expired
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 size={13} />
                          Active
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <Users size={28} className="text-slate-300" />
                      <p className="mt-3 font-medium text-slate-700">
                        No customers found
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Try another search or refresh the data.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          Showing {filteredCustomers.length} of {customers.length} customers
        </div>
      </section>
    </div>
  );
}
