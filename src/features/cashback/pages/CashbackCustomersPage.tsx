import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Search, RefreshCw, Users, Wallet, Clock3, Gift, X, ChevronRight } from "lucide-react";

type Customer = { id: string; first_name?: string | null; last_name?: string | null; phone?: string | null; email?: string | null; status?: string | null; customer_type?: string | null };
type Cashback = {
  id: string; order_id: string; customer_id: string; eligible_amount_paise: number | null;
  cashback_base_paise: number | null; cashback_percentage: number | null; cashback_amount_paise: number | null;
  credited_amount_paise: number | null; scheduled_credit_at: string | null; credited_at: string | null;
  status: string; wallet_transaction_id: string | null; created_at: string;
};
type Order = { id: string; order_number?: string | null; order_status?: string | null };
type WalletTx = { id: string; expires_at: string | null; created_at?: string | null };
type CreditLot = { source_transaction_id: string; original_amount_paise: number; remaining_amount_paise: number; expires_at: string | null; status: string };

const money = (paise: number | null | undefined) => `₹${((Number(paise) || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (value?: string | null) => value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—";
const customerName = (c?: Customer) => c ? [c.first_name, c.last_name].filter(Boolean).join(" ").trim() || "Unnamed customer" : "Unknown customer";

export default function CashbackCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cashbacks, setCashbacks] = useState<Cashback[]>([]);
  const [orders, setOrders] = useState<Record<string, Order>>({});
  const [transactions, setTransactions] = useState<Record<string, WalletTx>>({});
  const [lots, setLots] = useState<CreditLot[]>([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [customerRes, cashbackRes] = await Promise.all([
        supabase.from("customers").select("id, first_name, last_name, phone, email, status, customer_type").order("created_at", { ascending: false }).limit(2000),
        supabase.from("order_cashback").select("id, order_id, customer_id, eligible_amount_paise, cashback_base_paise, cashback_percentage, cashback_amount_paise, credited_amount_paise, scheduled_credit_at, credited_at, status, wallet_transaction_id, created_at").order("created_at", { ascending: false }).limit(3000),
      ]);
      if (customerRes.error) throw customerRes.error;
      if (cashbackRes.error) throw cashbackRes.error;
      const customerRows = (customerRes.data || []) as Customer[];
      const cashbackRows = (cashbackRes.data || []) as Cashback[];
      setCustomers(customerRows); setCashbacks(cashbackRows);

      const orderIds = [...new Set(cashbackRows.map(x => x.order_id).filter(Boolean))];
      const txIds = [...new Set(cashbackRows.map(x => x.wallet_transaction_id).filter(Boolean))] as string[];
      const [orderRes, txRes] = await Promise.all([
        orderIds.length ? supabase.from("orders").select("id, order_number, order_status").in("id", orderIds) : Promise.resolve({ data: [], error: null } as any),
        txIds.length ? supabase.from("wallet_transactions").select("id, expires_at, created_at").in("id", txIds) : Promise.resolve({ data: [], error: null } as any),
      ]);
      if (orderRes.error) throw orderRes.error;
      if (txRes.error) throw txRes.error;
      setOrders(Object.fromEntries(((orderRes.data || []) as Order[]).map(x => [x.id, x])));
      const txRows = (txRes.data || []) as WalletTx[];
      setTransactions(Object.fromEntries(txRows.map(x => [x.id, x])));
      const actualTxIds = txRows.map(x => x.id);
      if (actualTxIds.length) {
        const lotRes = await supabase.from("wallet_credit_lots").select("source_transaction_id, original_amount_paise, remaining_amount_paise, expires_at, status").in("source_transaction_id", actualTxIds);
        if (lotRes.error) throw lotRes.error;
        setLots((lotRes.data || []) as CreditLot[]);
      } else setLots([]);
    } catch (e: any) {
      console.error("Cashback customers load failed:", e);
      setError(e?.message || "Unable to load customer cashback data.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const cashbackByCustomer = useMemo(() => {
    const map: Record<string, Cashback[]> = {};
    cashbacks.forEach(row => { (map[row.customer_id] ||= []).push(row); });
    return map;
  }, [cashbacks]);

  const summaries = useMemo(() => customers.map(customer => {
    const rows = cashbackByCustomer[customer.id] || [];
    return {
      customer, rows,
      earned: rows.filter(x => ["credited", "partially_reversed", "reversed"].includes(x.status)).reduce((s, x) => s + (x.credited_amount_paise || 0), 0),
      pending: rows.filter(x => x.status === "pending").reduce((s, x) => s + (x.cashback_amount_paise || 0), 0),
      credited: rows.filter(x => x.status === "credited").reduce((s, x) => s + (x.credited_amount_paise || 0), 0),
    };
  }).filter(x => x.rows.length > 0 || search.trim()), [customers, cashbackByCustomer, search]);

  const filtered = summaries.filter(x => {
    const q = search.trim().toLowerCase(); if (!q) return true;
    return [x.customer.id, customerName(x.customer), x.customer.phone, x.customer.email].some(v => String(v || "").toLowerCase().includes(q));
  }).sort((a, b) => b.earned - a.earned);
  const selected = customers.find(x => x.id === selectedId) || null;
  const selectedRows = selected ? (cashbackByCustomer[selected.id] || []).slice().sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()) : [];
  const selectedSummary = summaries.find(x => x.customer.id === selectedId);
  const totalEarned = cashbacks.filter(x => ["credited", "partially_reversed", "reversed"].includes(x.status)).reduce((s,x) => s + (x.credited_amount_paise || 0), 0);
  const totalPending = cashbacks.filter(x => x.status === "pending").reduce((s,x) => s + (x.cashback_amount_paise || 0), 0);

  return <div className="space-y-6 p-4 md:p-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="text-2xl font-semibold text-slate-900">Customer Cashback History</h1><p className="mt-1 text-sm text-slate-500">View customer-wise cashback earned, pending credits and order history.</p></div>
      <button onClick={() => void load()} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>Refresh</button>
    </div>

    {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <Stat icon={<Users size={19}/>} label="Customers with cashback" value={String(summaries.filter(x => x.rows.length).length)} />
      <Stat icon={<Gift size={19}/>} label="Total cashback credited" value={money(totalEarned)} />
      <Stat icon={<Clock3 size={19}/>} label="Pending cashback" value={money(totalPending)} />
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(420px,1.1fr)]">
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-4"><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold text-slate-900">Customers</h2><span className="text-xs text-slate-500">{filtered.length} results</span></div><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, phone, email or customer ID" className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400"/></div></div>
        <div className="max-h-[650px] overflow-auto">
          {loading ? <div className="p-8 text-center text-sm text-slate-500">Loading customers…</div> : filtered.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">No matching customers found.</div> : filtered.map(x => <button key={x.customer.id} onClick={() => setSelectedId(x.customer.id)} className={`flex w-full items-center justify-between gap-3 border-b border-slate-100 p-4 text-left hover:bg-slate-50 ${selectedId === x.customer.id ? "bg-slate-50" : ""}`}>
            <div className="min-w-0"><div className="truncate font-medium text-slate-900">{customerName(x.customer)}</div><div className="mt-1 truncate text-xs text-slate-500">{x.customer.phone || x.customer.email || x.customer.id}</div><div className="mt-1 text-xs text-slate-400">{x.rows.length} cashback record{x.rows.length === 1 ? "" : "s"}</div></div>
            <div className="shrink-0 text-right"><div className="font-semibold text-slate-900">{money(x.earned)}</div><div className="mt-1 text-xs text-amber-600">Pending {money(x.pending)}</div></div><ChevronRight size={16} className="shrink-0 text-slate-400"/>
          </button>)}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {!selected ? <div className="flex min-h-[360px] flex-col items-center justify-center p-8 text-center"><Wallet size={34} className="mb-3 text-slate-300"/><h2 className="font-semibold text-slate-800">Select a customer</h2><p className="mt-1 max-w-sm text-sm text-slate-500">Choose a customer from the list to view their cashback summary, orders and credit expiry details.</p></div> : <>
          <div className="flex items-start justify-between border-b border-slate-100 p-4"><div className="min-w-0"><h2 className="text-lg font-semibold text-slate-900">{customerName(selected)}</h2><p className="mt-1 break-all text-xs text-slate-500">{selected.phone || "No phone"} · {selected.email || "No email"}</p><p className="mt-1 break-all text-[11px] text-slate-400">ID: {selected.id}</p></div><button onClick={() => setSelectedId(null)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
          <div className="grid grid-cols-2 gap-3 border-b border-slate-100 p-4 sm:grid-cols-3"><Mini label="Credited" value={money(selectedSummary?.credited)}/><Mini label="Pending" value={money(selectedSummary?.pending)}/><Mini label="Total earned" value={money(selectedSummary?.earned)}/></div>
          <div className="p-4"><h3 className="mb-3 font-semibold text-slate-900">Cashback by order</h3>
            {selectedRows.length === 0 ? <p className="text-sm text-slate-500">No cashback history for this customer.</p> : <div className="space-y-3">{selectedRows.map(row => {
              const order = orders[row.order_id]; const tx = row.wallet_transaction_id ? transactions[row.wallet_transaction_id] : undefined;
              const lot = row.wallet_transaction_id ? lots.find(x => x.source_transaction_id === row.wallet_transaction_id) : undefined;
              return <div key={row.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2"><div><div className="font-medium text-slate-900">{order?.order_number || `Order ${row.order_id.slice(0,8)}`}</div><div className="mt-1 text-xs text-slate-500">{order?.order_status || "Order status unavailable"} · Created {date(row.created_at)}</div></div><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.status === "credited" ? "bg-emerald-50 text-emerald-700" : row.status === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>{row.status.replaceAll("_", " ")}</span></div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3"><Value label="Cashback base" value={money(row.cashback_base_paise)}/><Value label="Cashback amount" value={money(row.cashback_amount_paise)}/><Value label="Credited" value={money(row.credited_amount_paise)}/><Value label="Rate" value={`${Number(row.cashback_percentage || 0).toFixed(2)}%`}/><Value label="Scheduled credit" value={date(row.scheduled_credit_at)}/><Value label="Credited on" value={date(row.credited_at)}/></div>
                {(tx?.expires_at || lot?.expires_at) && <div className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">Wallet credit expiry: <strong>{date(lot?.expires_at || tx?.expires_at)}</strong>{lot ? <span> · Remaining in lot: <strong>{money(lot.remaining_amount_paise)}</strong> · {lot.status}</span> : null}</div>}
                <div className="mt-2 break-all text-[10px] text-slate-400">Cashback ID: {row.id}</div>
              </div>;
            })}</div>}
          </div>
        </>}
      </section>
    </div>
    <p className="text-xs text-slate-400">Read-only view. This page does not modify cashback records or wallet balances. Lists up to 2,000 customers and 3,000 latest cashback records.</p>
  </div>;
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) { return <div className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2 text-sm text-slate-500">{icon}{label}</div><div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div></div>; }
function Mini({ label, value }: { label: string; value: string }) { return <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">{label}</div><div className="mt-1 font-semibold text-slate-900">{value}</div></div>; }
function Value({ label, value }: { label: string; value: string }) { return <div><div className="text-xs text-slate-500">{label}</div><div className="mt-0.5 font-medium text-slate-800">{value}</div></div>; }
