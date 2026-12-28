import { useState } from "react";
import { useNavigate, Outlet, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  Search,
  User,
  LayoutDashboard,
  Ticket,
  HelpCircle,
  FileText,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ErrorBoundary from "../components/ErrorBoundary";
import Button from "../components/Button";

const adminNavItems = [
  { name: "Dashboard", icon: LayoutDashboard, to: "/" },
  { name: "Tickets", icon: Ticket, to: "/tickets" },
  { name: "Help Center", icon: HelpCircle, to: "/help-center" },
  { name: "Articles", icon: FileText, to: "/admin/articles" },
  { name: "Users", icon: User, to: "/admin/users" },
];

const agentNavItems = [
  { name: "Dashboard", icon: LayoutDashboard, to: "/" },
  { name: "Tickets", icon: Ticket, to: "/tickets" },
  { name: "Help Center", icon: HelpCircle, to: "/help-center" },
];

const customerNavItems = [
  { name: "Dashboard", icon: LayoutDashboard, to: "/" },
  { name: "My Tickets", icon: Ticket, to: "/tickets" },
  { name: "Help Center", icon: HelpCircle, to: "/help-center" },
];

const navItemsByRole = {
  admin: adminNavItems,
  agent: agentNavItems,
  customer: customerNavItems,
};

// Map a route path to its human-readable page name for the top bar title.
const pageTitle = (pathname) => {
  if (pathname === "/") return "Dashboard";
  if (pathname === "/tickets") return "Tickets";
  if (pathname === "/tickets/new") return "New ticket";
  if (pathname.startsWith("/tickets/")) return "Ticket details";
  if (pathname.startsWith("/help-center")) return "Help Center";
  if (pathname.startsWith("/admin/articles")) return "Articles";
  if (pathname.startsWith("/admin/users")) return "Users";
  return "TicketPilot";
};

export default function Layout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const navItems = user ? navItemsByRole[user.role] || customerNavItems : [];
  const location = useLocation();
  const activePath = location.pathname;

  const handleSignOut = () => {
    logout();
    navigate("/login");
    setSidebarOpen(false);
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
      navigate(`/tickets?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const initials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const displayUser = user
    ? { name: user.name, role: user.role, email: user.email }
    : { name: "Guest", role: "Customer", email: "" };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar — deep navy flex column, user block pinned to bottom */}
      <aside
        className={`flex flex-col fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-brand-navy transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:relative md:translate-x-0`}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5 text-brand-brass" />
            <span className="font-serif text-xl font-bold text-white tracking-tight">
              TicketPilot
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden rounded-xl p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="mt-4 px-3 space-y-1 flex-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive = activePath === item.to || activePath.startsWith(item.to + "/");
            return (
              <button
                key={item.name}
                onClick={() => {
                  navigate(item.to);
                  setSidebarOpen(false);
                }}
                className={`relative flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-ivory/70 hover:bg-white/5 hover:text-white"
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-brand-brass"
                    aria-hidden="true"
                  />
                )}
                <item.icon className={`h-5 w-5 ${isActive ? "text-brand-brass" : "text-ivory/60"}`} />
                {item.name}
              </button>
            );
          })}
        </nav>
        <div className="p-6 border-t border-white/10 shrink-0">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-9 w-9 flex items-center justify-center rounded-full bg-white/10 text-ivory text-xs font-semibold border border-white/10">
              {initials(displayUser.name)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">
                {displayUser.name}
              </p>
              <p className="text-xs text-ivory/70 truncate">{displayUser.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white border border-white/20 hover:bg-white/5 hover:text-white transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar — white with hairline bottom border */}
        <header className="h-16 border-b border-border bg-surface flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="md:hidden rounded-xl p-2 text-muted-ink hover:bg-slate-100 hover:text-muted-ink"
              aria-label="Toggle sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden md:flex items-center">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-ink" />
                <input
                  type="text"
                  placeholder="Search tickets…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="input input-sm pl-9 pr-3 w-48"
                />
              </div>
            </div>
            <h1 className="sr-only">{pageTitle(location.pathname)}</h1>
          </div>
          <div className="flex items-center gap-4 border-l border-border pl-6">
            <div className="h-9 w-9 flex items-center justify-center rounded-full bg-brand-navy text-white text-xs font-semibold border border-white/10">
              {initials(displayUser.name)}
            </div>
            <div className="text-right hidden md:block">
              <p className="text-sm font-semibold text-ink">
                {displayUser.name}
              </p>
              <p className="text-xs text-muted-ink">{displayUser.role}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-brand-bg p-4 md:p-6">
          <ErrorBoundary key={location.pathname}><Outlet /></ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
