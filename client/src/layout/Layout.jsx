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

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-100 bg-white shadow-soft transform transition-transform duration-300 ease-in-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:relative md:translate-x-0`}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <span className="text-xl font-bold text-brand-text tracking-tight">
            TicketPilot
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="mt-4 px-3 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                navigate(item.to);
                setSidebarOpen(false);
              }}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </button>
          ))}
        </nav>
        <div className="mt-auto p-6 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-indigo-50 p-1.5">
              <User className="h-5 w-5 text-indigo-600" />
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-brand-text truncate">
                {displayUser.name}
              </p>
              <p className="text-xs text-slate-500 truncate">{displayUser.role}</p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSignOut}
            className="w-full"
          >
            <LogOut className="h-4 w-4 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="md:hidden rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Toggle sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold text-brand-text">{pageTitle(location.pathname)}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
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
            <div className="hidden md:flex items-center gap-3">
              <div className="rounded-full bg-indigo-50 p-1.5">
                <User className="h-5 w-5 text-indigo-600" />
              </div>
              <div className="text-right hidden md:block">
                <p className="text-sm font-semibold text-brand-text">
                  {displayUser.name}
                </p>
                <p className="text-xs text-slate-500">{displayUser.role}</p>
              </div>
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
