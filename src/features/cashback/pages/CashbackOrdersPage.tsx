import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { RefreshCw, Search, SlidersHorizontal, Eye, X, Loader2, AlertCircle, CalendarClock, Wallet, ShoppingBag } from "lucide-react";
import { supabase } from "@/lib/supabase";

type CashbackStatus =
  | "pending"
  | "credited"
  | "partially_reversed"
  | "reversed"
  | "cancelled"
  | "not_eligible";

interface CashbackRecord {
  id: string;
  order_id: string;
  customer_id: string | null;
  rule_id: string | null;
  eligible_amount_paise: number | null;
  cashback_base_paise: number | null;
  cashback_percentage: number | null;
  cashback_amount_paise: number | null;
  credited_amount_paise: number | null;
  reversed_amount_paise: number | null;
  scheduled_credit_at: string | null;
  credited_at: string | null;
  status: CashbackStatus;
  rule_snapshot: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

interface OrderInfo {
  id: string;
  order_number: string | null;
  order_status: string | null;
  total_amount: number | null;
  delivered_at: string | null;
}

type Row = CashbackRecord & { order: OrderInfo | null };

const money = (paise: number | null | undefined) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })
    .format((Number(paise) || 0) / 100);

const dateTime = (value: string | null | undefined) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const statusLabel = (status: CashbackStatus) => status.replaceAll("_", " ");
const statusClass = (status: CashbackStatus) => {
  switch (status) {
    case "credited": return "bg-emerald-50 text-emerald-700";
    case "pending": return "bg-amber-50 text-amber-700";
    case "cancelled":
    case "reversed": return "bg-rose-50 text-rose-700";
    case "partially_reversed": return "bg-orange-50 text-orange-700";
    default: return "bg-slate-100 text-slate-600";
  }
};

const filters: Array<{ label: string; value: "all" | CashbackStatus }> = [
  { label: "All statuses", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Credited", value: "credited" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Not eligible", value: "not_eligible" },
  { label: "Partially reversed", value: "partially_reversed" },
  { label: "Reversed", value: "reversed" },
];

export default function CashbackOrdersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | CashbackStatus>("all");
  const [selected, setSelected] = useState<Row | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const loadRows = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const { data: cashbackData, error: cashbackError } = await supabase
        .from("order_cashback")
        .select("id, order_id, customer_id, rule_id, eligible_amount_paise, cashback_base_paise, cashback_percentage, cashback_amount_paise, credited_amount_paise, reversed_amount_paise, scheduled_credit_at, credited_at, status, rule_snapshot, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(500);

      if (cashbackError) throw cashbackError;

      const cashbackRows = (cashbackData ?? []) as CashbackRecord[];
      const orderIds = [...new Set(cashbackRows.map((row) => row.order_id).filter(Boolean))];
      let orderMap = new Map<string, OrderInfo>();

      if (orderIds.length) {
        const { data: ordersData, error: ordersError } = await supabase
          .from("orders")
          .select("id, order_number, order_status, total_amount, delivered_at")
          .in("id", orderIds);

        if (ordersError) throw ordersError;
        orderMap = new Map(((ordersData ?? []) as OrderInfo[]).map((order) => [order.id, order]));
      }

      setRows(cashbackRows.map((row) => ({ ...row, order: orderMap.get(row.order_id) ?? null })));
    } catch (err: any) {
      console.error("Cashback orders load failed:", err);
      setError([err?.message, err?.details, err?.hint, err?.code].filter(Boolean).join(" · ") || "Unable to load cashback orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void loadRows(); }, [loadRows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      const statusMatches = status === "all" || row.status === status;
      const searchMatches = !q
        || (row.order?.order_number ?? "").toLowerCase().includes(q)
        || row.order_id.toLowerCase().includes(q)
        || (row.customer_id ?? "").toLowerCase().includes(q);
      return statusMatches && searchMatches;
    });
  }, [rows, search, status]);

  useEffect(() => { setPage(1); }, [search, status]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const creditedTotal = filtered.filter((r) => r.status === "credited")
    .reduce((sum, r) => sum + (r.credited_amount_paise ?? 0), 0);
  const pendingCount = filtered.filter((r) => r.status === "pending").length;

  if (loading) {
    return <div className="flex min-h-[360px] items-center justify-center gap-3 text-sm text-slate-500"><Loader2 className="animate-spin" size={20} />Loading cashback orders…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-violet-700">Cashback Admin</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">Cashback Orders</h1>
          <p className="mt-1 text-sm text-slate-500">Review cashback calculations, order status and credit timelines. This page is read-only.</p>
        </div>
        <button onClick={() => void loadRows(true)} disabled={refreshing} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />Refresh
        </button>
      </div>

      {error && <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><AlertCircle size={18} className="mt-0.5 shrink-0" /><div><p className="font-semibold">Could not load cashback orders</p><p className="mt-1 break-words">{error}</p><button onClick={() => void loadRows(true)} className="mt-2 font-semibold underline">Try again</button></div></div>}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Matching cashback records</p><p className="mt-2 text-2xl font-bold text-slate-950">{filtered.length.toLocaleString("en-IN")}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Pending records</p><p className="mt-2 text-2xl font-bold text-amber-700">{pendingCount.toLocaleString("en-IN")}</p></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Credited amount in results</p><p className="mt-2 text-2xl font-bold text-emerald-700">{money(creditedTotal)}</p></div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order number, order ID or customer ID…" className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100" />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={16} className="text-slate-500" />
            <select value={status} onChange={(e) => setStatus(e.target.value as "all" | CashbackStatus)} className="min-w-44 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400">
              {filters.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <div className="px-6 py-14 text-center"><ShoppingBag size={28} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-800">No cashback records found</p><p className="mt-1 text-sm text-slate-500">Try another search term or status filter.</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer ID</th>
                  <th className="px-5 py-3 font-semibold">Cashback base</th>
                  <th className="px-5 py-3 font-semibold">Cashback</th>
                  <th className="px-5 py-3 font-semibold">Credited</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Scheduled / credited</th>
                  <th className="px-5 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4"><p className="font-semibold text-slate-900">{row.order?.order_number || `Order ${row.order_id.slice(0, 8)}…`}</p><p className="mt-1 text-xs text-slate-500">{row.order?.order_status || "Order details unavailable"}</p></td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-600">{row.customer_id ? `${row.customer_id.slice(0, 8)}…` : "Guest / unavailable"}</td>
                    <td className="px-5 py-4 font-medium text-slate-800">{money(row.cashback_base_paise)}</td>
                    <td className="px-5 py-4 font-semibold text-slate-900">{money(row.cashback_amount_paise)}</td>
                    <td className="px-5 py-4 font-medium text-emerald-700">{money(row.credited_amount_paise)}</td>
                    <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(row.status)}`}>{statusLabel(row.status)}</span></td>
                    <td className="px-5 py-4 text-xs text-slate-600">{dateTime(row.credited_at || row.scheduled_credit_at)}</td>
                    <td className="px-5 py-4 text-right"><button onClick={() => setSelected(row)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Eye size={14} />View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} records · latest 500 loaded</p>
          <div className="flex items-center gap-2"><button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Previous</button><span className="text-xs text-slate-600">Page {page} of {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next</button></div>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelected(null); }}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4"><div><p className="text-xs font-medium text-violet-700">Cashback record</p><h2 className="mt-1 text-lg font-bold text-slate-950">{selected.order?.order_number || selected.order_id}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Detail label="Status"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(selected.status)}`}>{statusLabel(selected.status)}</span></Detail>
              <Detail label="Order status">{selected.order?.order_status || "—"}</Detail>
              <Detail label="Eligible merchandise amount">{money(selected.eligible_amount_paise)}</Detail>
              <Detail label="Cashback base after exclusions">{money(selected.cashback_base_paise)}</Detail>
              <Detail label="Cashback percentage">{selected.cashback_percentage ?? "—"}%</Detail>
              <Detail label="Expected cashback">{money(selected.cashback_amount_paise)}</Detail>
              <Detail label="Credited amount">{money(selected.credited_amount_paise)}</Detail>
              <Detail label="Reversed amount">{money(selected.reversed_amount_paise)}</Detail>
              <Detail label="Scheduled credit">{dateTime(selected.scheduled_credit_at)}</Detail>
              <Detail label="Actually credited">{dateTime(selected.credited_at)}</Detail>
              <Detail label="Order delivered">{dateTime(selected.order?.delivered_at)}</Detail>
              <Detail label="Record created">{dateTime(selected.created_at)}</Detail>
              <Detail label="Order ID"><span className="break-all font-mono text-xs">{selected.order_id}</span></Detail>
              <Detail label="Customer ID"><span className="break-all font-mono text-xs">{selected.customer_id || "—"}</span></Detail>
              <Detail label="Cashback rule ID"><span className="break-all font-mono text-xs">{selected.rule_id || "—"}</span></Detail>
            </div>
            {selected.rule_snapshot && <div className="px-5 pb-5"><h3 className="mb-2 text-sm font-bold text-slate-800">Rule snapshot applied to this order</h3><pre className="overflow-x-auto rounded-xl bg-slate-50 p-4 text-xs text-slate-700">{JSON.stringify(selected.rule_snapshot, null, 2)}</pre></div>}
            <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-4 text-xs text-slate-500"><CalendarClock size={15} />Read-only view. No wallet or cashback records are modified here.</div>
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-slate-100 p-3"><p className="text-xs text-slate-500">{label}</p><div className="mt-1 break-words text-sm font-semibold text-slate-800">{children}</div></div>;
}
