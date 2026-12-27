import { ClipboardList, LayoutDashboard, Settings, Users, History, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import AppLogo from "@/components/shared/AppLogo";

interface Props { open: boolean; onClose: () => void }

const navigation = [
  { label: "Overview", path: "/cashback", icon: LayoutDashboard, end: true },
  { label: "Cashback Settings", path: "/cashback/settings", icon: Settings },
  { label: "Cashback Orders", path: "/cashback/orders", icon: ClipboardList },
  { label: "Customers", path: "/cashback/customers", icon: Users },
  { label: "Processing History", path: "/cashback/processing", icon: History },
];

export default function CashbackSidebar({ open, onClose }: Props) {
  return <>
    <button type="button" aria-label="Close navigation overlay" onClick={onClose}
      className={`fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-[2px] transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-out lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-[88px] shrink-0 items-center border-b border-slate-200/80 px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><AppLogo /></div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-950">T&M Jewels</p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-700">Cashback Admin</p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close navigation" className="ml-auto inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 lg:hidden"><X size={18} /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5 [scrollbar-width:thin]">
        <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-400">Cashback Management</p>
        <nav className="space-y-1">
          {navigation.map(({ label, path, icon: Icon, end }) => <NavLink key={path} to={path} end={end} onClick={onClose}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition ${isActive ? "bg-slate-950 text-white shadow-[0_6px_18px_rgba(15,23,42,0.14)]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
            {({ isActive }) => <>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isActive ? "bg-white/10 text-white" : "text-slate-400 group-hover:text-slate-700"}`}><Icon size={17} strokeWidth={1.8} /></span>
              <span className="min-w-0 flex-1 truncate">{label}</span>
            </>}
          </NavLink>)}
        </nav>
      </div>
      <div className="shrink-0 border-t border-slate-200/80 p-3">
        <NavLink to="/dashboard" onClick={onClose} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50"><LayoutDashboard size={16} /></span>
          Back to Main Admin
        </NavLink>
      </div>
    </aside>
  </>;
}
