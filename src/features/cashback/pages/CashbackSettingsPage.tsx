import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type CashbackRule = {
  id: string;
  name: string;
  is_active: boolean;
  cashback_percentage: number;
  minimum_order_paise: number;
  maximum_cashback_paise: number;
  credit_delay_days: number;
  validity_days: number;
  exclude_sale_products: boolean;
  exclude_coupon_orders: boolean;
  cashback_on_wallet_payment: boolean;
  cashback_on_play_earn_payment: boolean;
};

type FormState = {
  name: string;
  is_active: boolean;
  cashback_percentage: string;
  minimum_order_rupees: string;
  maximum_cashback_rupees: string;
  credit_delay_days: string;
  validity_days: string;
  exclude_sale_products: boolean;
  exclude_coupon_orders: boolean;
  cashback_on_wallet_payment: boolean;
  cashback_on_play_earn_payment: boolean;
};

const RULE_COLUMNS =
  "id, name, is_active, cashback_percentage, minimum_order_paise, maximum_cashback_paise, credit_delay_days, validity_days, exclude_sale_products, exclude_coupon_orders, cashback_on_wallet_payment, cashback_on_play_earn_payment";

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

const toForm = (rule: CashbackRule): FormState => ({
  name: rule.name ?? "Default Cashback",
  is_active: rule.is_active,
  cashback_percentage: String(rule.cashback_percentage ?? 5),
  minimum_order_rupees: String((rule.minimum_order_paise ?? 49900) / 100),
  maximum_cashback_rupees: String((rule.maximum_cashback_paise ?? 15000) / 100),
  credit_delay_days: String(rule.credit_delay_days ?? 7),
  validity_days: String(rule.validity_days ?? 60),
  exclude_sale_products: Boolean(rule.exclude_sale_products),
  exclude_coupon_orders: Boolean(rule.exclude_coupon_orders),
  cashback_on_wallet_payment: Boolean(rule.cashback_on_wallet_payment),
  cashback_on_play_earn_payment: Boolean(rule.cashback_on_play_earn_payment),
});

function NumberField({
  label,
  hint,
  value,
  onChange,
  suffix,
  min = 0,
  max,
  step = "1",
}: {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-slate-800">{label}</span>
      <span className="mt-1 block text-xs leading-5 text-slate-500">{hint}</span>
      <span className="mt-2 flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-violet-400 focus-within:ring-4 focus-within:ring-violet-100">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 rounded-xl bg-transparent px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none"
        />
        {suffix && <span className="pr-3 text-xs font-semibold text-slate-500">{suffix}</span>}
      </span>
    </label>
  );
}

function Toggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-slate-800">{title}</span>
        <span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-violet-600"
      />
    </label>
  );
}

export default function CashbackSettingsPage() {
  const [rule, setRule] = useState<CashbackRule | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRule = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    setSuccess("");

    try {
      const { data, error: queryError } = await supabase
        .from("cashback_rules")
        .select(RULE_COLUMNS)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (queryError) throw queryError;
      if (!data) {
        setRule(null);
        setForm(null);
        return;
      }

      const loadedRule = data as CashbackRule;
      setRule(loadedRule);
      setForm(toForm(loadedRule));
    } catch (err) {
      console.error("Cashback settings load failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load cashback settings.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRule();
  }, [loadRule]);

  const validationError = useMemo(() => {
    if (!form) return "";
    const percentage = Number(form.cashback_percentage);
    const minimum = Number(form.minimum_order_rupees);
    const maximum = Number(form.maximum_cashback_rupees);
    const delay = Number(form.credit_delay_days);
    const validity = Number(form.validity_days);

    if (!form.name.trim()) return "Rule name is required.";
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100)
      return "Cashback percentage must be between 0 and 100.";
    if (!Number.isFinite(minimum) || minimum < 0) return "Minimum order amount cannot be negative.";
    if (!Number.isFinite(maximum) || maximum < 0) return "Maximum cashback cannot be negative.";
    if (!Number.isInteger(delay) || delay < 0) return "Credit delay must be a whole number of 0 or more days.";
    if (!Number.isInteger(validity) || validity < 1) return "Validity must be at least 1 day.";
    return "";
  }, [form]);

  const dirty = useMemo(() => {
    if (!rule || !form) return false;
    return JSON.stringify(form) !== JSON.stringify(toForm(rule));
  }, [form, rule]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setSuccess("");
  };

  const saveRule = async () => {
    if (!rule || !form || validationError) return;
    setSaving(true);
    setError("");
    setSuccess("");
    setConfirmSave(false);

    try {
      const { data, error: rpcError } = await supabase.rpc("admin_update_cashback_rule", {
        p_rule_id: rule.id,
        p_name: form.name.trim(),
        p_is_active: form.is_active,
        p_cashback_percentage: Number(form.cashback_percentage),
        p_minimum_order_paise: Math.round(Number(form.minimum_order_rupees) * 100),
        p_maximum_cashback_paise: Math.round(Number(form.maximum_cashback_rupees) * 100),
        p_credit_delay_days: Number(form.credit_delay_days),
        p_validity_days: Number(form.validity_days),
        p_exclude_sale_products: form.exclude_sale_products,
        p_exclude_coupon_orders: form.exclude_coupon_orders,
        p_cashback_on_wallet_payment: form.cashback_on_wallet_payment,
        p_cashback_on_play_earn_payment: form.cashback_on_play_earn_payment,
      });

      if (rpcError) throw rpcError;
      const updated = (Array.isArray(data) ? data[0] : data) as CashbackRule | null;
      if (updated) {
        setRule(updated);
        setForm(toForm(updated));
      } else {
        await loadRule(true);
      }
      setSuccess("Cashback settings saved. These changes apply to new orders only.");
    } catch (err) {
      console.error("Cashback settings save failed:", err);
      setError(err instanceof Error ? err.message : "Unable to save cashback settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center gap-3 text-sm font-medium text-slate-500">
        <Loader2 className="animate-spin" size={20} /> Loading cashback settings…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/cashback" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900">
            <ArrowLeft size={16} /> Back to overview
          </Link>
          <p className="mt-4 text-sm font-semibold text-violet-700">Cashback Admin</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Cashback settings</h1>
          <p className="mt-1 text-sm text-slate-500">Manage the global cashback rule for new eligible orders.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadRule(true)}
          disabled={refreshing || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div><p className="font-semibold">Something went wrong</p><p className="mt-1 break-words">{error}</p></div>
        </div>
      )}
      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p className="font-semibold">{success}</p>
        </div>
      )}

      {!rule || !form ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-semibold text-amber-900">No active cashback rule found</p>
          <p className="mt-1 text-sm text-amber-800">This page edits an existing rule. Create/activate the initial rule in the database before using this form.</p>
        </div>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2"><SlidersHorizontal size={18} className="text-violet-600" /><h2 className="font-bold text-slate-950">Basic rule</h2></div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-sm font-semibold text-slate-800">Rule name</span>
                <input value={form.name} onChange={(e) => update("name", e.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
              </label>
              <NumberField label="Cashback percentage" hint="Percentage of the eligible cashback base." value={form.cashback_percentage} onChange={(v) => update("cashback_percentage", v)} suffix="%" min={0} max={100} step="0.01" />
              <NumberField label="Minimum eligible order amount" hint="Minimum eligible merchandise value, after applicable discounts." value={form.minimum_order_rupees} onChange={(v) => update("minimum_order_rupees", v)} suffix="₹" min={0} step="0.01" />
              <NumberField label="Maximum cashback per order" hint="Upper limit on cashback for one order." value={form.maximum_cashback_rupees} onChange={(v) => update("maximum_cashback_rupees", v)} suffix="₹" min={0} step="0.01" />
              <NumberField label="Credit delay after delivery" hint="Cashback becomes eligible for processing after delivery plus this delay." value={form.credit_delay_days} onChange={(v) => update("credit_delay_days", v)} suffix="days" min={0} />
              <NumberField label="Cashback validity" hint="Number of days the credited cashback remains valid." value={form.validity_days} onChange={(v) => update("validity_days", v)} suffix="days" min={1} />
              <div className="sm:col-span-2">
                <Toggle title="Cashback rule active" description="When switched off, new orders will not receive a cashback snapshot under this rule." checked={form.is_active} onChange={(v) => update("is_active", v)} />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-bold text-slate-950">Eligibility and exclusions</h2>
            <p className="mt-1 text-sm text-slate-500">Choose which order types and payment portions qualify for cashback.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Toggle title="Exclude sale / special-offer products" description="Do not calculate cashback on products marked as an active special offer." checked={form.exclude_sale_products} onChange={(v) => update("exclude_sale_products", v)} />
              <Toggle title="Exclude coupon orders" description="Orders using a coupon code or coupon ID are not eligible." checked={form.exclude_coupon_orders} onChange={(v) => update("exclude_coupon_orders", v)} />
              <Toggle title="Allow cashback on Main Wallet payment" description="If enabled, the merchandise portion funded by Main Wallet can also qualify." checked={form.cashback_on_wallet_payment} onChange={(v) => update("cashback_on_wallet_payment", v)} />
              <Toggle title="Allow cashback on Play & Earn payment" description="If enabled, the merchandise portion funded by Play & Earn can also qualify." checked={form.cashback_on_play_earn_payment} onChange={(v) => update("cashback_on_play_earn_payment", v)} />
            </div>
          </section>

          <section className="rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
            <div className="flex items-start gap-3"><ShieldCheck size={19} className="mt-0.5 shrink-0 text-violet-700" /><div><h2 className="font-bold text-slate-900">Existing orders are protected</h2><p className="mt-1 text-sm leading-6 text-slate-600">Saving changes updates the global rule only. Cashback already snapshotted for existing orders keeps its original settings and scheduled credit details.</p></div></div>
            <div className="mt-4 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
              <p>Current cashback: <strong>{form.cashback_percentage || "0"}%</strong></p>
              <p>Maximum per order: <strong>{money(Math.round((Number(form.maximum_cashback_rupees) || 0) * 100))}</strong></p>
            </div>
          </section>

          {validationError && <p className="text-sm font-medium text-rose-700">{validationError}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => { setForm(toForm(rule)); setError(""); setSuccess(""); }} disabled={!dirty || saving} className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Discard changes</button>
            <button type="button" onClick={() => setConfirmSave(true)} disabled={!dirty || Boolean(validationError) || saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"><Save size={16} /> Save cashback settings</button>
          </div>

          {confirmSave && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-cashback-title">
              <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                <h2 id="confirm-cashback-title" className="text-lg font-bold text-slate-950">Save cashback changes?</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">This will update the active global rule for new orders. Existing order cashback snapshots will not change.</p>
                <div className="mt-6 flex justify-end gap-3">
                  <button type="button" onClick={() => setConfirmSave(false)} disabled={saving} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700">Cancel</button>
                  <button type="button" onClick={() => void saveRule()} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} Confirm save</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
