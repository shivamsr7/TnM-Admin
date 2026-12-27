import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, UserCircle } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface Props { onMenuClick: () => void }

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/cashback": { title: "Cashback Overview", subtitle: "Monitor cashback performance and activity" },
  "/cashback/settings": { title: "Cashback Settings", subtitle: "Configure cashback eligibility and rules" },
  "/cashback/orders": { title: "Cashback Orders", subtitle: "Review order-level cashback records" },
  "/cashback/customers": { title: "Cashback Customers", subtitle: "Review customer cashback activity" },
  "/cashback/processing": { title: "Processing History", subtitle: "Monitor scheduled cashback processing" },
};

function getPageMeta(path: string) {
  if (pageTitles[path]) return pageTitles[path];
  const match = Object.keys(pageTitles).filter(p => p !== "/cashback").find(p => path.startsWith(`${p}/`));
  return (match && pageTitles[match]) || { title: "Cashback Management", subtitle: "Manage your store cashback programme" };
}

export default function CashbackHeader({ onMenuClick }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const { title, subtitle } = getPageMeta(location.pathname);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setEmail(data.user?.email ?? ""); });
    return () => { active = false; };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };

  return <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
    <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
      <button type="button" onClick={onMenuClick} aria-label="Open cashback navigation" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden"><Menu size={20} /></button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700">T&M Jewels · Cashback</p>
        <div className="mt-0.5 flex min-w-0 items-baseline gap-2">
          <h1 className="truncate text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">{title}</h1>
          <span className="hidden truncate text-xs text-slate-400 md:block">{subtitle}</span>
        </div>
      </div>
      <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-white"><UserCircle size={17} /></span>
        <span className="max-w-[180px]"><span className="block text-xs font-semibold text-slate-800">Administrator</span><span className="block truncate text-[10px] text-slate-400">{email || "Admin account"}</span></span>
      </div>
      <button type="button" onClick={handleLogout} aria-label="Sign out" title="Sign out" className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-red-600"><LogOut size={18} /></button>
    </div>
  </header>;
}
