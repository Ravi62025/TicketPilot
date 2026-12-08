import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Ticket,
  Search,
  Filter,
  Clock,
  Plus,
  Tag,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Input from "../components/Input";
import Select from "../components/Select";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ticketAPI } from "../api/tickets";

const STATUS_BADGE = {
  open: "primary",
  in_progress: "warning",
  resolved: "success",
  closed: "default",
};
const PRIORITY_BADGE = {
  low: "default",
  medium: "primary",
  high: "warning",
  urgent: "danger",
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];
const PRIORITY_OPTIONS = [
  { value: "", label: "All priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];
const SORT_OPTIONS = [
  { value: "updatedAt_desc", label: "Recently updated" },
  { value: "createdAt_desc", label: "Newest first" },
  { value: "createdAt_asc", label: "Oldest first" },
];

export default function Tickets() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    sort: "updatedAt_desc",
  });
  const [loading, setLoading] = useState(false);

  const isCustomer = user?.role === "customer";

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.search && { search: filters.search }),
        ...(filters.status && { status: filters.status }),
        ...(filters.priority && { priority: filters.priority }),
        ...(filters.sort && { sort: filters.sort }),
      };
      const res = await ticketAPI.list(params);
      setTickets(res.data.data);
      setPagination((prev) => ({ ...prev, ...res.data.pagination }));
    } catch (error) {
      toast({ type: "error", message: "Failed to load tickets" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [filters.search, filters.status, filters.priority, pagination.page, pagination.limit]);

  const handleSearch = (e) => {
    setFilters({ ...filters, search: e.target.value });
    setPagination({ ...pagination, page: 1 });
  };

  const handleFilterChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
    setPagination({ ...pagination, page: 1 });
  };

  const handleSortChange = (e) => {
    setFilters({ ...filters, sort: e.target.value });
    setPagination({ ...pagination, page: 1 });
  };

  const goToPage = (page) => {
    setPagination({ ...pagination, page });
  };

  // Simple customer view: list of their own tickets
  if (isCustomer) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-brand-text">My Tickets</h2>
            <p className="text-slate-500 text-sm">
              Track the status of your support tickets
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate("/tickets/new")}>
            <Plus className="h-4 w-4 mr-2" /> New ticket
          </Button>
        </div>

        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Search className="h-4 w-4 text-slate-400" />
            <span className="text-sm font-medium text-slate-600">Search</span>
          </div>
          <Input
            placeholder="Search subject or description…"
            value={filters.search}
            onChange={handleSearch}
          />
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Subject</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Updated</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 rounded-full skeleton" />
                        <div className="w-64 h-4 skeleton" />
                      </div>
                    </td>
                  </tr>
                ) : tickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center">
                      <EmptyState
                        icon={<Ticket className="h-10 w-10 text-slate-300" />}
                        title="No tickets found"
                        description="You don't have any tickets yet. Create one to get started."
                      />
                    </td>
                  </tr>
                ) : (
                  tickets.map((t) => (
                    <tr key={t._id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <Link to={`/tickets/${t._id}`} className="font-medium text-brand-text hover:underline">
                          {t.subject}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={STATUS_BADGE[t.status]}>
                          {t.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={PRIORITY_BADGE[t.priority]}>
                          {t.priority}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 text-right">
                        {new Date(t.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button variant="ghost" size="sm" onClick={() => navigate(`/tickets/${t._id}`)}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {pagination.pages > 1 && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} tickets
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page === 1}
                onClick={() => goToPage(pagination.page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page === pagination.pages}
                onClick={() => goToPage(pagination.page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Staff view: full table with search, filters, sorting, pagination
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-text">Tickets</h2>
          <p className="text-slate-500 text-sm">
            Manage customer support tickets
          </p>
        </div>
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Search className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Search</span>
            </div>
            <Input
              placeholder="Search subject or description…"
              value={filters.search}
              onChange={handleSearch}
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Status</span>
            </div>
            <Select value={filters.status} onChange={(e) => handleFilterChange("status", e.target.value)}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Tag className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Priority</span>
            </div>
            <Select value={filters.priority} onChange={(e) => handleFilterChange("priority", e.target.value)}>
              {PRIORITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Sort</span>
            </div>
            <Select value={filters.sort} onChange={handleSortChange}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Subject</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Agent</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Priority</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Updated</th>
                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-full skeleton" />
                      <div className="w-64 h-4 skeleton" />
                    </div>
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center">
                    <EmptyState
                      icon={<Ticket className="h-10 w-10 text-slate-300" />}
                      title="No tickets found"
                      description="No tickets match your current filters."
                    />
                  </td>
                </tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t._id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <Link to={`/tickets/${t._id}`} className="font-medium text-brand-text hover:underline">
                        {t.subject}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {t.customer?.name || "Unknown"}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {t.assignedAgent?.name || "Unassigned"}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={STATUS_BADGE[t.status]}>
                        {t.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={PRIORITY_BADGE[t.priority]}>
                        {t.priority}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 capitalize">
                      {t.category}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 text-right">
                      {new Date(t.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/tickets/${t._id}`)}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-500">
            Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} tickets
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === 1}
              onClick={() => goToPage(pagination.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={pagination.page === pagination.pages}
              onClick={() => goToPage(pagination.page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
