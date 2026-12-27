import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Loader2,
  Play,
  RefreshCw,
  Wallet,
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
  customer_id: string | null;
  cashback_amount_paise: number | null;
  credited_amount_paise: number | null;
  status: CashbackStatus;
  scheduled_credit_at: string | null;
  credited_at: string | null;
  created_at: string;
}

interface OrderRow {
  id: string;
  order_number: string | null;
  order_status: string | null;
  delivered_at: string | null;
}

const money = (paise: number | null | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format((paise ?? 0) / 100);

const dateTime = (value: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const statusClass = (status: CashbackStatus) => {
  if (status === "credited") return "bg-emerald-50 text-emerald-700";
  if (status === "pending") return "bg-amber-50 text-amber-700";
  if (status === "cancelled" || status === "reversed") return "bg-rose-50 text-rose-700";
  if (status === "partially_reversed") return "bg-orange-50 text-orange-700";
  return "bg-slate-100 text-slate-600";
};

export default function CashbackProcessingPage() {
  const [rows, setRows] = useState<CashbackRow[]>([]);
  const [orders, setOrders] = useState<Record<string, OrderRow>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"due" | "upcoming" | "history">("due");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const result = await supabase
        .from("order_cashback")
        .select("id, order_id, customer_id, cashback_amount_paise, credited_amount_paise, status, scheduled_credit_at, credited_at, created_at")
        .order("created_at", { ascending: false })
        .limit(1000);
      if (result.error) throw result.error;
      const cashbackRows = (result.data ?? []) as CashbackRow[];
      setRows(cashbackRows);

      const ids = [...new Set(cashbackRows.map((row) => row.order_id).filter(Boolean))];
      if (ids.length) {
        const orderResult = await supabase
          .from("orders")
          .select("id, order_number, order_status, delivered_at")
          .in("id", ids);
        if (orderResult.error) throw orderResult.error;
        const mapped: Record<string, OrderRow> = {};
        (orderResult.data ?? []).forEach((order: OrderRow) => (mapped[order.id] = order));
        setOrders(mapped);
      } else {
        setOrders({});
      }
    } catch (err) {
      console.error("Cashback processing page load failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load cashback processing data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const now = Date.now();
  const pending = rows.filter((row) => row.status === "pending");
  const due = pending.filter((row) => row.scheduled_credit_at && new Date(row.scheduled_credit_at).getTime() <= now);
  const upcoming = pending.filter((row) => row.scheduled_credit_at && new Date(row.scheduled_credit_at).getTime() > now);
  const unscheduled = pending.filter((row) => !row.scheduled_credit_at);
  const credited = rows.filter((row) => row.status === "credited");
  const creditedTotal = credited.reduce((sum, row) => sum + (row.credited_amount_paise ?? 0), 0);
  const dueTotal = due.reduce((sum, row) => sum + (row.cashback_amount_paise ?? 0), 0);

  const visibleRows = useMemo(() => {
    if (tab === "due") return [...due].sort((a, b) => (a.scheduled_credit_at ?? "").localeCompare(b.scheduled_credit_at ?? ""));
    if (tab === "upcoming") return [...upcoming].sort((a, b) => (a.scheduled_credit_at ?? "").localeCompare(b.scheduled_credit_at ?? ""));
    return [...credited].sort((a, b) => (b.credited_at ?? "").localeCompare(a.credited_at ?? ""));
  }, [tab, rows]);

  const runProcessing = async () => {
    if (!window.confirm("Process all cashback credits that are due now? This will add eligible cashback to customer Main Wallets.")) return;
    setProcessing(true);
    setError("");
    setNotice("");
    try {
      const { data, error: rpcError } = await supabase.rpc("admin_process_order_cashback_credits");
      if (rpcError) throw rpcError;
      const processedAt = data?.processed_at ? dateTime(data.processed_at) : "just now";
      setNotice(`Cashback processing request completed (${processedAt}). Refreshing records…`);
      await load(true);
    } catch (err) {
      console.error("Cashback processing action failed:", err);
      setError(err instanceof Error ? err.message : "Unable to process cashback credits.");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-[360px] items-center justify-center gap-3 text-sm text-slate-500"><Loader2 className="animate-spin" size={20} />Loading cashback processing…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Cashback Processing</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor due credits, upcoming credits and completed wallet credits.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load(true)} disabled={refreshing || processing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />Refresh
          </button>
          <button onClick={runProcessing} disabled={processing || due.length === 0} className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50">
            {processing ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {processing ? "Processing…" : "Process due cashback"}
          </button>
        </div>
      </div>

      {error && <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"><AlertCircle size={18} className="mt-0.5 shrink-0" /><span>{error}</span></div>}
      {notice && <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"><CheckCircle2 size={18} className="mt-0.5 shrink-0" /><span>{notice}</span></div>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat title="Due for processing" value={String(due.length)} detail={`${money(dueTotal)} scheduled`} icon={Clock3} />
        <Stat title="Upcoming credits" value={String(upcoming.length)} detail="Waiting for scheduled date" icon={CalendarClock} />
        <Stat title="Pending without schedule" value={String(unscheduled.length)} detail="Review order delivery status" icon={AlertCircle} />
        <Stat title="Total credited" value={money(creditedTotal)} detail={`${credited.length} successful credits`} icon={Wallet} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">Processing queue</h2>
            <p className="mt-1 text-xs text-slate-500">Only due records are included in the manual processing action.</p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {([ ["due", `Due (${due.length})`], ["upcoming", `Upcoming (${upcoming.length})`], ["history", `Credited (${credited.length})`] ] as const).map(([key, label]) => (
              <button key={key} onClick={() => setTab(key)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${tab === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>
            ))}
          </div>
        </div>

        {tab === "due" && unscheduled.length > 0 && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{unscheduled.length} pending record(s) have no scheduled credit date. These are not included in the processing queue.</div>}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="px-3 py-3">Order</th><th className="px-3 py-3">Customer ID</th><th className="px-3 py-3">Order status</th><th className="px-3 py-3">Cashback</th><th className="px-3 py-3">Scheduled / credited</th><th className="px-3 py-3">Record status</th></tr></thead>
            <tbody>
              {visibleRows.map((row) => {
                const order = orders[row.order_id];
                return <tr key={row.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70">
                  <td className="px-3 py-3"><div className="font-semibold text-slate-800">{order?.order_number ?? row.order_id.slice(0, 8) + "…"}</div><div className="mt-1 text-[11px] text-slate-400">{row.order_id}</div></td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">{row.customer_id ?? "Guest / unavailable"}</td>
                  <td className="px-3 py-3 capitalize text-slate-600">{order?.order_status?.replaceAll("_", " ") ?? "—"}<div className="mt-1 text-xs text-slate-400">Delivered: {dateTime(order?.delivered_at ?? null)}</div></td>
                  <td className="px-3 py-3 font-semibold text-slate-800">{money(tab === "history" ? row.credited_amount_paise : row.cashback_amount_paise)}</td>
                  <td className="px-3 py-3 text-slate-600">{dateTime(tab === "history" ? row.credited_at : row.scheduled_credit_at)}</td>
                  <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(row.status)}`}>{row.status.replaceAll("_", " ")}</span></td>
                </tr>;
              })}
              {visibleRows.length === 0 && <tr><td colSpan={6} className="px-3 py-12 text-center text-sm text-slate-400">{tab === "due" ? "No cashback credits are due right now." : tab === "upcoming" ? "No upcoming cashback credits." : "No credited cashback records yet."}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-400">Processing is performed by the existing server-side cashback processor. The page does not write wallet balances or create wallet transactions directly.</p>
    </div>
  );
}

function Stat({ title, value, detail, icon: Icon }: { title: string; value: string; detail: string; icon: typeof Wallet }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-medium text-slate-500">{title}</p><p className="mt-3 text-2xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-xs text-slate-500">{detail}</p></div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><Icon size={20} /></span></div></div>;
}
