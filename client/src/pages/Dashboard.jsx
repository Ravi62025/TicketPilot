import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket, Plus, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Skeleton from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { ticketAPI } from "../api/tickets";

const STATUSES = [
  { key: "open", label: "Open", variant: "primary" },
  { key: "in_progress", label: "In Progress", variant: "warning" },
  { key: "resolved", label: "Resolved", variant: "success" },
  { key: "closed", label: "Closed", variant: "default" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCustomer = user?.role === "customer";

  const [counts, setCounts] = useState({});
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      setLoading(true);
      try {
        // One request per status; the API returns pagination.total for each filter.
        const results = await Promise.all(
          STATUSES.map(({ key }) => ticketAPI.list({ status: key, limit: 1 }))
        );
        const next = {};
        results.forEach((res, i) => {
          next[STATUSES[i].key] = res.data.pagination?.total ?? 0;
        });
        setCounts(next);
        setTotal(
          results.reduce(
            (sum, res) => sum + (res.data.pagination?.total ?? 0),
            0
          )
        );
      } catch (error) {
        setCounts({});
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };
    fetchCounts();
  }, []);

  const handleCreateTicket = () => navigate("/tickets/new");
  const handleViewTickets = () => navigate("/tickets");

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-brand-text">Dashboard</h2>
        <p className="mt-1 text-slate-500">
          Welcome back, {user?.name || "there"}.
        </p>
      </div>

      {/* Ticket counts by status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          [0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <div className="flex flex-col items-center justify-center h-32">
                <Skeleton width="40%" height="1.5rem" className="mb-3" />
                <Skeleton width="20%" height="1rem" />
              </div>
            </Card>
          ))
        ) : (
          STATUSES.map((s) => (
            <Card key={s.key} className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                    {s.label}
                  </p>
                  <div className="mt-1 text-3xl font-bold text-brand-text">
                    {counts[s.key] ?? 0}
                  </div>
                </div>
                <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center">
                  <Badge variant={s.variant} className="text-xs">
                    {s.label}
                  </Badge>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {isCustomer ? (
          <Card className="p-6 flex flex-col justify-center text-center">
            <h3 className="text-lg font-semibold text-brand-text mb-2">
              Need help?
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Create a new support ticket and track its progress.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="primary" onClick={handleCreateTicket} className="w-full">
                <Plus className="h-4 w-4 mr-2" /> Create ticket
              </Button>
              <Button
                variant="outline"
                onClick={handleViewTickets}
                className="w-full"
              >
                <ArrowRight className="h-4 w-4 mr-2" /> View my tickets
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="p-6 flex flex-col justify-center text-center">
            <h3 className="text-lg font-semibold text-brand-text mb-2">
              Manage tickets
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              View and manage all customer support tickets.
            </p>
            <Button
              variant="primary"
              onClick={handleViewTickets}
              className="w-full"
            >
              <ArrowRight className="h-4 w-4 mr-2" /> View all tickets
            </Button>
          </Card>
        )}
        <Card className="p-6">
          <h3 className="text-lg font-semibold text-brand-text mb-4">
            Quick stats
          </h3>
          <div className="space-y-3">
            {STATUSES.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-600">{s.label}</span>
                <span className="font-medium text-brand-text">
                  {counts[s.key] ?? 0}
                </span>
              </div>
            ))}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="text-slate-600">Total</span>
              <span className="font-semibold text-brand-text">{total}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
