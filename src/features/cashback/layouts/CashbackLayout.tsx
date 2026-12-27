import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CashbackSidebar from "../components/CashbackSidebar";
import CashbackHeader from "../components/CashbackHeader";

export default function CashbackLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);
  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sidebarOpen]);

  return <div className="min-h-screen bg-[#f6f7f9] text-slate-900">
    <CashbackSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    <div className="min-h-screen lg:pl-[272px]">
      <CashbackHeader onMenuClick={() => setSidebarOpen(true)} />
      <main className="min-w-0 px-4 pb-8 pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6">
        <div className="mx-auto w-full max-w-[1600px]"><Outlet /></div>
      </main>
    </div>
  </div>;
}
