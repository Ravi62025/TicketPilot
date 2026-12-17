import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  Filter,
  Clock,
  Plus,
  ChevronLeft,
  ChevronRight,
  Users as UsersIcon,
  AlertTriangle,
  RefreshCw,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Input from "../components/Input";
import Select from "../components/Select";
import Modal from "../components/Modal";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { usersAPI } from "../api/users";

const ROLE_BADGE = {
  customer: "default",
  agent: "primary",
  admin: "danger",
};

const ROLE_OPTIONS = [
  { value: "", label: "All roles" },
  { value: "customer", label: "Customer" },
  { value: "agent", label: "Agent" },
  { value: "admin", label: "Admin" },
];

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "deactivated", label: "Deactivated" },
];

const PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

export default function Users() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { toast } = useToast();

  const [usersList, setUsersList] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const requestIdRef = useRef(0);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  // confirmTarget.isActive is the NEW state we are about to set:
  // true = reactivate the person, false = deactivate the person.
  const [confirmTarget, setConfirmTarget] = useState(null); // { id, name, isActive }

  // Add agent modal form state
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Debounced local search state so search doesn't hit the server on every keystroke.
  const [typedSearch, setTypedSearch] = useState(searchParams.get("search") || "");
  const searchTimerRef = useRef(null);

  const isAdmin = user?.role === "admin";

  // Current page derived from the URL (default 1).
  const rawPage = parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  // Filters derive from the URL — single source of truth.
  const filters = {
    search: searchParams.get("search") || "",
    role: searchParams.get("role") || "",
    status: searchParams.get("status") || "",
  };

  // Sync typed search back from the URL (Back button, Clear filters, etc.).
  useEffect(() => {
    setTypedSearch(searchParams.get("search") || "");
  }, [searchParams.get("search")]);

  // Debounce: write typed search to the URL after 300ms without typing.
  // When the box is emptied, delete the search parameter instead of search=.
  // Skip when the typed text already equals the URL search value so a page
  // refresh doesn't reset the page parameter.
  useEffect(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = setTimeout(() => {
      if (typedSearch === filters.search) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (typedSearch) {
            next.set("search", typedSearch);
          } else {
            next.delete("search");
          }
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, [typedSearch, filters.search]);

  const fetchUsers = async () => {
    requestIdRef.current += 1;
    const currentRequestId = requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: PAGE_SIZE,
        ...(filters.search && { search: filters.search }),
        ...(filters.role && { role: filters.role }),
        ...(filters.status && { status: filters.status }),
      };
      const res = await usersAPI.list(params);
      // Ignore stale responses from superseded requests.
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setUsersList(res.data.data);
      setPagination((prev) => ({ ...prev, ...res.data.pagination }));
    } catch {
      if (currentRequestId !== requestIdRef.current) {
        return;
      }
      setError("Failed to load users");
      toast({ type: "error", message: "Failed to load users" });
    } finally {
      // Only clear loading for the latest request.
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [searchParams.toString()]);

  // Clamp the URL page to the last page if it exceeds the server's page count.
  useEffect(() => {
    if (pagination.pages > 0 && page > pagination.pages) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set("page", String(pagination.pages));
          return next;
        },
        { replace: true }
      );
    }
  }, [pagination.pages, page]);

  const updateUrl = (updates, resetPage = true) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (resetPage) next.delete("page");
        Object.entries(updates).forEach(([key, value]) => {
          if (value) {
            next.set(key, value);
          } else {
            next.delete(key);
          }
        });
        return next;
      },
      { replace: true }
    );
  };

  const handleFilterChange = (key, value) => {
    updateUrl({ [key]: value }, true);
  };

  // Changing any filter or search resets the page to 1.
  const handleSearchChange = (e) => {
    setTypedSearch(e.target.value);
  };

  // Remove every search, role, status and page parameter from the URL.
  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const goToPage = (nextPage) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("page", String(nextPage));
      return next;
    });
  };

  const showingFrom = (page - 1) * pagination.limit + 1;
  const showingTo = Math.min(page * pagination.limit, pagination.total);

  // Is this row the logged-in admin? (user.id is text, u._id may be an object id)
  const isOwnAccount = (targetUser) =>
    String(targetUser._id) === String(user?.id);

  // `isActive` here is the NEW state: true = reactivate, false = deactivate.
  const handleToggleStatus = (targetUser, isActive) => {
    setConfirmTarget({ id: targetUser._id, name: targetUser.name, isActive });
    setConfirmModalOpen(true);
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    setConfirmModalOpen(false);
    try {
      await usersAPI.toggleStatus(confirmTarget.id, confirmTarget.isActive);
      toast({
        type: "success",
        message: `User ${confirmTarget.isActive ? "reactivated" : "deactivated"} successfully`,
      });
      fetchUsers();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update user status";
      toast({ type: "error", message: msg });
    } finally {
      setConfirmTarget(null);
    }
  };

  // Can the current user deactivate/reactivate this target?
  // Disabled for: own account, and any admin account.
  const canManage = (targetUser) => {
    if (!isAdmin) return false;
    if (isOwnAccount(targetUser)) return false;
    if (targetUser.role === "admin") return false;
    return true;
  };

  // Add agent modal handlers
  const handleAddOpen = () => {
    setFormData({ name: "", email: "", password: "" });
    setFormErrors({});
    setAddModalOpen(true);
  };

  const handleAddClose = () => {
    setAddModalOpen(false);
  };

  const handleAddChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (formErrors[e.target.name]) {
      setFormErrors({ ...formErrors, [e.target.name]: "" });
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name) newErrors.name = "Name is required";
    else if (formData.name.length > 100) newErrors.name = "Name must be under 100 characters";
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Valid email is required";
    }
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }
    setFormErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSubmitting(true);
    try {
      await usersAPI.create({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
      toast({ type: "success", message: "Agent created" });
      handleAddClose();
      fetchUsers();
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) {
        const fieldErrors = {};
        data.errors.forEach((errItem) => {
          fieldErrors[errItem.path] = errItem.msg;
        });
        setFormErrors(fieldErrors);
      } else {
        // Show server error (e.g. "Email already registered") inside the modal.
        setFormErrors({ _server: data?.message || "Failed to create agent" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const roleTooltip = (targetUser) => {
    if (!isAdmin) return "Admins only";
    if (isOwnAccount(targetUser)) return "Cannot manage your own account";
    if (targetUser.role === "admin") return "Admin accounts cannot be deactivated";
    return targetUser.isActive !== false ? "Deactivate user" : "Reactivate user";
  };

  const statusBadgeVariant = (isActive) => (isActive !== false ? "success" : "danger");

  // Always render header, filters and both modals so Add agent works in every
  // state (loading, error, empty). The table / loading / error / empty content
  // is conditionally rendered inside the single return below.
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-brand-text">Users</h2>
          <p className="text-slate-500 text-sm">
            Manage team members and customer accounts
          </p>
        </div>
        {isAdmin && (
          <Button variant="primary" onClick={handleAddOpen}>
            <Plus className="h-4 w-4 mr-2" /> Add agent
          </Button>
        )}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Search className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Search</span>
            </div>
            <Input
              placeholder="Search name or email…"
              value={typedSearch}
              onChange={handleSearchChange}
            />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Role</span>
            </div>
            <Select
              value={filters.role}
              onChange={(e) => handleFilterChange("role", e.target.value)}
            >
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="text-sm font-medium text-slate-600">Status</span>
            </div>
            <Select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div />
        </div>
      </Card>

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4].map((i) => (
            <Card key={i} className="p-6">
              <div className="flex flex-col items-center justify-center h-32">
                <div className="w-12 h-12 rounded-full skeleton" />
                <div className="w-64 h-4 skeleton" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-center py-12 text-center">
          <EmptyState
            icon={<AlertTriangle className="h-10 w-10 text-red-400" />}
            title="Something went wrong"
            description={error}
            action={
              <Button variant="outline" onClick={fetchUsers} startIcon={<RefreshCw size={18} />}>
                Retry
              </Button>
            }
          />
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && usersList.length === 0 && (
        <div className="space-y-6">
          <EmptyState
            icon={<UsersIcon className="h-12 w-12 text-slate-300" />}
            title="No users found"
            description="Try a different search or filter."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        </div>
      )}

      {/* Table */}
      {!loading && !error && usersList.length > 0 && (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Created</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr
                    key={u._id}
                    className="border-b border-slate-50 hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-indigo-50 p-1.5">
                          <UserIcon className="h-4 w-4 text-indigo-600" />
                        </div>
                        <p className="text-sm font-medium text-brand-text truncate">
                          {u.name}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 truncate max-w-[220px]">
                      {u.email}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={ROLE_BADGE[u.role] || "default"}>
                        {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={statusBadgeVariant(u.isActive)}>
                        {u.isActive !== false ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 text-right">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {canManage(u) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleStatus(u, u.isActive === false)}
                          title={roleTooltip(u)}
                        >
                          {u.isActive !== false ? "Deactivate" : "Reactivate"}
                        </Button>
                      )}
                      {!canManage(u) && (
                        <span className="text-xs text-slate-400" title={roleTooltip(u)}>
                          {isOwnAccount(u) ? "You" : u.role === "admin" ? "Admin" : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-500">
            Showing {showingFrom} to {showingTo} of {pagination.total} users
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => goToPage(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === pagination.pages}
              onClick={() => goToPage(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Add agent modal — rendered unconditionally so it works in every state. */}
      <Modal isOpen={addModalOpen} onClose={handleAddClose} title="Add Agent">
        <form onSubmit={handleAddSubmit} className="space-y-4">
          {formErrors._server && (
            <p className="mt-1 text-xs text-danger">{formErrors._server}</p>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full name
            </label>
            <Input
              name="name"
              placeholder="Agent Smith"
              value={formData.name}
              onChange={handleAddChange}
              className={formErrors.name ? "border-danger focus:ring-danger focus:border-danger" : ""}
            />
            {formErrors.name && <p className="mt-1 text-xs text-danger">{formErrors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                name="email"
                placeholder="agent@company.com"
                value={formData.email}
                onChange={handleAddChange}
                className={`pl-10 ${formErrors.email ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
              />
            </div>
            {formErrors.email && <p className="mt-1 text-xs text-danger">{formErrors.email}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input
                name="password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleAddChange}
                className={`pl-10 ${formErrors.password ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
              />
            </div>
            {formErrors.password && <p className="mt-1 text-xs text-danger">{formErrors.password}</p>}
          </div>
          <p className="text-xs text-slate-500">
            The new user will be created as an agent.
          </p>
          <div className="pt-4 flex justify-end gap-3">
            <Button variant="outline" type="button" onClick={handleAddClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              loading={submitting}
              disabled={submitting}
            >
              Create agent
            </Button>
          </div>
        </form>
      </Modal>

      {/* Deactivate/Reactivate confirmation modal. confirmTarget.isActive is the
          new state: true = reactivate, false = deactivate. */}
      {confirmTarget && (
        <Modal
          isOpen={confirmModalOpen}
          onClose={() => {
            setConfirmModalOpen(false);
            setConfirmTarget(null);
          }}
          title={confirmTarget.isActive ? "Reactivate user?" : "Deactivate user?"}
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              {confirmTarget.isActive
                ? `Reactivate "${confirmTarget.name}" so they can log in again?`
                : `Deactivating "${confirmTarget.name}" will immediately end their session. They will not be able to log in, and any tickets assigned to them will become unassigned.`}
            </p>
            <div className="pt-4 flex justify-end gap-3">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setConfirmModalOpen(false);
                  setConfirmTarget(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant={confirmTarget.isActive ? "primary" : "danger"}
                type="button"
                onClick={handleConfirmToggle}
              >
                {confirmTarget.isActive ? "Reactivate" : "Deactivate"}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}