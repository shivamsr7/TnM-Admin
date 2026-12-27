import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarClock,
  Clock3,
  Gift,
  Loader2,
  RefreshCw,
  Settings2,
  ShoppingBag,
  Wallet,
  XCircle,
} from "lucide-react";

import { supabase } from "@/lib/supabase";

type CashbackStatus =
  | "pending"
  | "credited"
  | "partially_reversed"
  | "reversed"
  | "cancelled"
  | "not_eligible";

interface CashbackRow {
  id: string;
  order_id: string;
  customer_id: string;
  status: CashbackStatus;
  cashback_amount_paise: number | null;
  credited_amount_paise: number | null;
  scheduled_credit_at: string | null;
  credited_at: string | null;
  created_at: string;
}

interface CashbackRule {
  id: string;
  name: string;
  is_active: boolean;
  cashback_percentage: number;
  minimum_order_paise: number;
  maximum_cashback_paise: number;
  credit_delay_days: number;
  validity_days: number;
}

interface DashboardData {
  rows: CashbackRow[];
  rule: CashbackRule | null;
}

const money = (paise: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise || 0) / 100);

const dateTime = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const shortId = (value: string) => `${value.slice(0, 8)}…`;

const logCashbackDashboard = (
  event: string,
  details?: Record<string, unknown>
) => {
  // Keep dashboard diagnostics grouped and easy to filter in DevTools.
  console.info(`[Cashback Dashboard] ${event}`, details ?? {});
};

function statusClasses(status: CashbackStatus) {
  switch (status) {
    case "credited":
      return "bg-emerald-50 text-emerald-700";
    case "pending":
      return "bg-amber-50 text-amber-700";
    case "cancelled":
    case "reversed":
      return "bg-rose-50 text-rose-700";
    case "partially_reversed":
      return "bg-orange-50 text-orange-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function StatCard({
  title,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  detail: string;
  icon: typeof Gift;
  tone: "violet" | "amber" | "emerald" | "slate";
}) {
  const tones = {
    violet: "bg-violet-50 text-violet-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
    slate: "bg-slate-100 text-slate-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">{detail}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon size={20} />
        </span>
      </div>
    </div>
  );
}

export default function CashbackDashboardPage() {
  const [data, setData] = useState<DashboardData>({ rows: [], rule: null });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    const startedAt = Date.now();
    logCashbackDashboard("Load started", {
      isRefresh,
      timestamp: new Date().toISOString(),
    });

    try {
      logCashbackDashboard("Starting Supabase queries", {
        cashbackTable: "order_cashback",
        ruleTable: "cashback_rules",
      });

      const [cashbackResult, ruleResult] = await Promise.all([
        supabase
          .from("order_cashback")
          .select(
            "id, order_id, customer_id, status, cashback_amount_paise, credited_amount_paise, scheduled_credit_at, credited_at, created_at"
          )
          .order("created_at", { ascending: false }),
        supabase
          .from("cashback_rules")
          .select(
            "id, name, is_active, cashback_percentage, minimum_order_paise, maximum_cashback_paise, credit_delay_days, validity_days"
          )
          .eq("is_active", true)
          .limit(1)
          .maybeSingle(),
      ]);

      logCashbackDashboard("order_cashback query completed", {
        rowCount: cashbackResult.data?.length ?? 0,
        error: cashbackResult.error
          ? {
              message: cashbackResult.error.message,
              details: cashbackResult.error.details,
              hint: cashbackResult.error.hint,
              code: cashbackResult.error.code,
            }
          : null,
      });

      logCashbackDashboard("cashback_rules query completed", {
        activeRuleFound: Boolean(ruleResult.data),
        error: ruleResult.error
          ? {
              message: ruleResult.error.message,
              details: ruleResult.error.details,
              hint: ruleResult.error.hint,
              code: ruleResult.error.code,
            }
          : null,
      });

      if (cashbackResult.error) {
        throw {
          source: "order_cashback",
          ...cashbackResult.error,
        };
      }

      if (ruleResult.error) {
        throw {
          source: "cashback_rules",
          ...ruleResult.error,
        };
      }

      setData({
        rows: (cashbackResult.data ?? []) as CashbackRow[],
        rule: (ruleResult.data ?? null) as CashbackRule | null,
      });

      logCashbackDashboard("Load succeeded", {
        cashbackRows: cashbackResult.data?.length ?? 0,
        activeRuleFound: Boolean(ruleResult.data),
        durationMs: Date.now() - startedAt,
      });
    } catch (err) {
      const dbError = err as {
        source?: string;
        message?: string;
        details?: string;
        hint?: string;
        code?: string;
      };

      const readableError = [
        dbError?.source ? `Query: ${dbError.source}` : null,
        dbError?.message,
        dbError?.details ? `Details: ${dbError.details}` : null,
        dbError?.hint ? `Hint: ${dbError.hint}` : null,
        dbError?.code ? `Code: ${dbError.code}` : null,
      ]
        .filter(Boolean)
        .join(" | ");

      console.error("[Cashback Dashboard] Load failed", {
        error: err,
        source: dbError?.source ?? "unknown",
        message: dbError?.message ?? null,
        details: dbError?.details ?? null,
        hint: dbError?.hint ?? null,
        code: dbError?.code ?? null,
        durationMs: Date.now() - startedAt,
      });

      setError(
        readableError ||
          (err instanceof Error ? err.message : JSON.stringify(err)) ||
          "Unable to load cashback dashboard. Check the browser console for details."
      );
    } finally {
      logCashbackDashboard("Load finished", {
        durationMs: Date.now() - startedAt,
      });
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const rows = data.rows;
  const creditedRows = rows.filter((row) => row.status === "credited");
  const pendingRows = rows.filter((row) => row.status === "pending");
  const cancelledRows = rows.filter((row) => row.status === "cancelled");

  const totalCredited = creditedRows.reduce(
    (sum, row) => sum + (row.credited_amount_paise ?? 0),
    0
  );
  const totalPending = pendingRows.reduce(
    (sum, row) => sum + (row.cashback_amount_paise ?? 0),
    0
  );
  const totalCancelled = cancelledRows.reduce(
    (sum, row) => sum + (row.cashback_amount_paise ?? 0),
    0
  );
  const eligibleOrders = rows.filter(
    (row) => row.status === "pending" || row.status === "credited"
  ).length;

  useEffect(() => {
    if (!loading && !error) {
      logCashbackDashboard("Dashboard data summary", {
        totalRows: rows.length,
        creditedRows: creditedRows.length,
        pendingRows: pendingRows.length,
        cancelledRows: cancelledRows.length,
        eligibleOrders,
        activeRuleFound: Boolean(data.rule),
      });
    }
  }, [
    loading,
    error,
    rows.length,
    creditedRows.length,
    pendingRows.length,
    cancelledRows.length,
    eligibleOrders,
    data.rule,
  ]);

  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-500">
          <Loader2 className="animate-spin" size={20} />
          Loading cashback overview…
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-violet-700">Cashback Admin</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor cashback earned, pending credits and recent order activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/cashback/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Settings2 size={16} />
            Cashback settings
          </Link>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 shrink-0 text-rose-600" size={19} />
            <div>
              <p className="font-semibold text-rose-800">Could not load cashback data</p>
              <p className="mt-1 break-words text-sm text-rose-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="shrink-0 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total cashback credited"
          value={money(totalCredited)}
          detail={`${creditedRows.length} successfully credited orders`}
          icon={Wallet}
          tone="violet"
        />
        <StatCard
          title="Pending cashback"
          value={money(totalPending)}
          detail={`${pendingRows.length} orders awaiting credit`}
          icon={Clock3}
          tone="amber"
        />
        <StatCard
          title="Eligible orders"
          value={eligibleOrders.toLocaleString("en-IN")}
          detail="Pending + credited cashback records"
          icon={ShoppingBag}
          tone="emerald"
        />
        <StatCard
          title="Cancelled cashback"
          value={money(totalCancelled)}
          detail={`${cancelledRows.length} cancelled records`}
          icon={XCircle}
          tone="slate"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-950">Recent cashback activity</h2>
              <p className="mt-1 text-xs text-slate-500">Latest cashback records across orders</p>
            </div>
            <Activity className="text-slate-400" size={19} />
          </div>

          {rows.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Gift className="mx-auto text-slate-300" size={30} />
              <p className="mt-3 font-semibold text-slate-700">No cashback activity yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Cashback records will appear here when eligible orders are created.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Order reference</th>
                    <th className="px-5 py-3 font-semibold">Cashback</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Scheduled / credited</th>
                    <th className="px-5 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.slice(0, 8).map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {shortId(row.order_id)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          Customer {shortId(row.customer_id)}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {money(row.credited_amount_paise ?? row.cashback_amount_paise ?? 0)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClasses(row.status)}`}>
                          {row.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-600">
                        {dateTime(row.credited_at ?? row.scheduled_credit_at)}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {dateTime(row.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Settings2 size={18} className="text-slate-500" />
            <h2 className="font-bold text-slate-950">Active cashback rule</h2>
          </div>

          {data.rule ? (
            <>
              <div className="mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500">{data.rule.name}</p>
                  <p className="mt-1 text-3xl font-bold tracking-tight text-slate-950">
                    {data.rule.cashback_percentage}%
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Active
                </span>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Minimum eligible amount</span>
                  <span className="font-semibold text-slate-800">{money(data.rule.minimum_order_paise)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Maximum cashback / order</span>
                  <span className="font-semibold text-slate-800">{money(data.rule.maximum_cashback_paise)}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Credit after delivery</span>
                  <span className="font-semibold text-slate-800">{data.rule.credit_delay_days} days</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500">Cashback validity</span>
                  <span className="font-semibold text-slate-800">{data.rule.validity_days} days</span>
                </div>
              </div>

              <Link
                to="/cashback/settings"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Manage rule
                <ArrowUpRight size={15} />
              </Link>
            </>
          ) : (
            <div className="mt-5 rounded-xl bg-amber-50 p-4">
              <p className="font-semibold text-amber-800">No active cashback rule</p>
              <p className="mt-1 text-sm text-amber-700">
                Create or activate a rule to enable cashback for eligible orders.
              </p>
              <Link
                to="/cashback/settings"
                className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-amber-800 underline underline-offset-4"
              >
                Open settings <ArrowDownRight size={15} />
              </Link>
            </div>
          )}
        </section>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-4">
        <div className="flex items-start gap-3">
          <CalendarClock className="mt-0.5 shrink-0 text-slate-500" size={18} />
          <div>
            <p className="text-sm font-semibold text-slate-800">How this dashboard counts cashback</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Credited totals use the credited amount recorded on each cashback row.
              Pending totals use the expected cashback amount. Cancelled totals are shown
              separately and are not included in credited or pending amounts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
