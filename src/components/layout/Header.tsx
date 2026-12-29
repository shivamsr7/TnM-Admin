import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Bell, ChevronDown, LogOut, Menu, Search, UserCircle, X,
  ShoppingBag, MessageSquare, Star, CheckCheck, ExternalLink, Users,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AdminHeaderProps { onMenuClick: () => void; }
type NotificationCategory = "order" | "service_request" | "review" | "collaboration";
interface AdminNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  reference_id: string | null;
  reference_label: string | null;
  target_path: string;
  is_read: boolean;
  created_at: string;
}
type NotificationFilter = "all" | NotificationCategory;
type NotificationSection = "new" | "older";

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Dashboard", subtitle: "Overview of your store" },
  "/products": { title: "Products", subtitle: "Manage your jewellery catalog" },
  "/orders": { title: "Orders", subtitle: "Track and manage customer orders" },
  "/customers": { title: "Customers", subtitle: "View and manage your customers" },
  "/customer-queries": { title: "Customer Queries", subtitle: "Manage support tickets and enquiries" },
  "/reviews": { title: "Reviews", subtitle: "Manage customer reviews" },
  "/collaborators": { title: "Collaborators", subtitle: "Manage creator applications and collaborators" },
};
function getPageMeta(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  const match = Object.keys(pageTitles).find((path) => path !== "/dashboard" && pathname.startsWith(`${path}/`));
  return (match && pageTitles[match]) || { title: "T&M Admin", subtitle: "Manage your store" };
}
function timeAgo(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}
function categoryLabel(category: NotificationCategory) {
  if (category === "order") return "Orders";
  if (category === "service_request") return "Service Requests";
  if (category === "review") return "Reviews";
  return "Collaborations";
}
function CategoryIcon({ category }: { category: NotificationCategory }) {
  if (category === "order") return <ShoppingBag size={17} />;
  if (category === "service_request") return <MessageSquare size={17} />;
  if (category === "review") return <Star size={17} />;
  return <Users size={17} />;
}

export default function AdminHeader({ onMenuClick }: AdminHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [notificationFilter, setNotificationFilter] = useState<NotificationFilter>("all");
  const [notificationSection, setNotificationSection] = useState<NotificationSection>("new");
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const notificationPanelRef = useRef<HTMLDivElement>(null);
  const { title, subtitle } = getPageMeta(location.pathname);
  const unreadCount = useMemo(() => notifications.filter((item) => !item.is_read).length, [notifications]);
  const sectionNotifications = useMemo(
    () => notifications.filter((item) => notificationSection === "new" ? !item.is_read : item.is_read),
    [notifications, notificationSection],
  );
  const filteredNotifications = useMemo(() => notificationFilter === "all"
    ? sectionNotifications
    : sectionNotifications.filter((item) => item.category === notificationFilter),
    [sectionNotifications, notificationFilter]);
  const olderCount = useMemo(() => notifications.filter((item) => item.is_read).length, [notifications]);

  const loadNotifications = useCallback(async (showLoader = false) => {
    if (showLoader) setNotificationsLoading(true);
    setNotificationError("");
    const { data, error } = await supabase
      .from("admin_notifications")
      .select("id, category, title, message, reference_id, reference_label, target_path, is_read, created_at")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) {
      console.error("Failed to load admin notifications:", error);
      setNotificationError("Unable to load notifications. Check admin_notifications access and run the SQL migration.");
    } else {
      setNotifications((data ?? []) as AdminNotification[]);
    }
    if (showLoader) setNotificationsLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setEmail(data.user?.email ?? ""); });
    void loadNotifications(true);
    const interval = window.setInterval(() => { if (active) void loadNotifications(); }, 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, [loadNotifications]);

  useEffect(() => {
    if (notificationsOpen) void loadNotifications(true);
  }, [notificationsOpen, loadNotifications]);

  useEffect(() => {
    if (!notificationsOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (notificationPanelRef.current && !notificationPanelRef.current.contains(event.target as Node)) setNotificationsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setNotificationsOpen(false); };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("mousedown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [notificationsOpen]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login", { replace: true });
  };
  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const value = search.trim();
    if (!value) return;
    navigate(`/customers?search=${encodeURIComponent(value)}`);
    setSearchOpen(false);
  };
  const markAsRead = async (item: AdminNotification) => {
    if (item.is_read) return;
    const { error } = await supabase.from("admin_notifications").update({ is_read: true }).eq("id", item.id);
    if (error) { console.error("Failed to mark notification as read:", error); return; }
    setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, is_read: true } : notification));
  };
  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((item) => !item.is_read).map((item) => item.id);
    if (!unreadIds.length) return;
    const { error } = await supabase.from("admin_notifications").update({ is_read: true }).in("id", unreadIds);
    if (error) { console.error("Failed to mark all notifications as read:", error); setNotificationError("Could not mark notifications as read."); return; }
    setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
  };
  const openNotification = async (item: AdminNotification) => {
    await markAsRead(item);
    setNotificationsOpen(false);
    navigate(item.target_path || "/dashboard");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-xl">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenuClick} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">T&M Jewels · Admin</p>
          <div className="mt-0.5 flex min-w-0 items-baseline gap-2"><h1 className="truncate text-lg font-semibold tracking-tight text-slate-950 sm:text-xl">{title}</h1><span className="hidden truncate text-xs text-slate-400 md:block">{subtitle}</span></div>
        </div>
        <div className="relative flex items-center gap-1.5 sm:gap-2">
          {searchOpen ? <form onSubmit={handleSearchSubmit} className="absolute right-0 top-12 z-50 flex w-[min(86vw,360px)] items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl sm:static sm:w-[260px] sm:rounded-xl sm:shadow-none"><Search size={18} className="ml-2 shrink-0 text-slate-400" /><input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers, orders..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-slate-400" /><button type="button" onClick={() => { setSearchOpen(false); setSearch(""); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close search"><X size={17} /></button></form> : <button type="button" onClick={() => setSearchOpen(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label="Search"><Search size={20} /></button>}

          <div className="relative" ref={notificationPanelRef}>
            <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} aria-expanded={notificationsOpen}>
              <Bell size={20} />
              {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
            </button>
            {notificationsOpen && <div className="fixed inset-x-2 top-[84px] z-[60] mx-auto flex max-h-[min(78dvh,620px)] w-auto max-w-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:mx-0 sm:max-h-[min(78vh,620px)] sm:w-[min(94vw,420px)]">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5"><div><h2 className="text-sm font-semibold text-slate-900">Notifications</h2><p className="mt-0.5 text-xs text-slate-500">{unreadCount ? `${unreadCount} unread` : "You're all caught up"}</p></div>{notificationSection === "new" && <button type="button" onClick={markAllAsRead} disabled={unreadCount === 0} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"><CheckCheck size={15} /> Mark all read</button>}</div>
              <div className="flex border-b border-slate-100 px-3 pt-2">
                <button type="button" onClick={() => { setNotificationSection("new"); setNotificationFilter("all"); }} className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${notificationSection === "new" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}>New ({unreadCount})</button>
                <button type="button" onClick={() => { setNotificationSection("older"); setNotificationFilter("all"); }} className={`border-b-2 px-3 py-2 text-xs font-semibold transition ${notificationSection === "older" ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`}>Older Notifications ({olderCount})</button>
              </div>
              <div className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 py-2">{([{ value: "all", label: "All" }, { value: "order", label: "Orders" }, { value: "service_request", label: "Service Requests" }, { value: "review", label: "Reviews" }, { value: "collaboration", label: "Collaborations" }] as const).map((filter) => <button key={filter.value} type="button" onClick={() => setNotificationFilter(filter.value)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition ${notificationFilter === filter.value ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>{filter.label}</button>)}</div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                {notificationsLoading && notifications.length === 0 ? <div className="p-8 text-center text-sm text-slate-500">Loading notifications…</div> : notificationError && notifications.length === 0 ? <div className="p-5 text-center text-sm text-rose-600">{notificationError}</div> : filteredNotifications.length === 0 ? <div className="p-8 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400"><Bell size={19} /></div><p className="mt-3 text-sm font-medium text-slate-700">No notifications</p><p className="mt-1 text-xs text-slate-400">New orders, service requests, reviews and collaborator applications will appear here.</p></div> : filteredNotifications.map((item) => <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3.5 text-left transition hover:bg-slate-50 ${item.is_read ? "bg-white" : "bg-amber-50/50"}`}><span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.category === "order" ? "bg-blue-50 text-blue-700" : item.category === "service_request" ? "bg-violet-50 text-violet-700" : item.category === "review" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}><CategoryIcon category={item.category} /></span><span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><span className="text-xs font-semibold text-slate-900">{item.title}</span><span className="shrink-0 text-[10px] text-slate-400">{timeAgo(item.created_at)}</span></span><span className="mt-1 block text-xs leading-5 text-slate-600">{item.message}</span><span className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-slate-400">{categoryLabel(item.category)}{item.reference_label ? ` · ${item.reference_label}` : ""} <ExternalLink size={10} /></span></span>{!item.is_read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-500" />}</button>)}
              </div>
              <div className="border-t border-slate-100 px-4 py-2 text-center text-[10px] text-slate-400">Read notifications move here immediately. Automatically refreshes every 30 seconds. Showing the latest 60 notifications.</div>
            </div>}
          </div>

          <div className="relative ml-1">
            <button type="button" onClick={() => setProfileOpen((value) => !value)} className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 shadow-sm transition hover:border-slate-300 hover:bg-slate-50" aria-expanded={profileOpen}><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-950 text-white"><UserCircle size={18} /></span><span className="hidden max-w-[150px] text-left sm:block"><span className="block text-xs font-semibold text-slate-800">Administrator</span><span className="block truncate text-[10px] text-slate-400">{email || "Admin account"}</span></span><ChevronDown size={15} className="hidden text-slate-400 sm:block" /></button>
            {profileOpen && <><button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Close account menu" onClick={() => setProfileOpen(false)} /><div className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl"><div className="border-b border-slate-100 px-3 py-3"><p className="text-xs font-semibold text-slate-900">Administrator</p><p className="mt-0.5 truncate text-[11px] text-slate-400">{email || "Signed in"}</p></div><Link to="/settings" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Account settings</Link><button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"><LogOut size={16} />Sign out</button></div></>}
          </div>
        </div>
      </div>
    </header>
  );
}
