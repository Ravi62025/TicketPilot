import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Ticket,
  AlertTriangle,
  Plus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Skeleton from "../components/Skeleton";
import EmptyState from "../components/EmptyState";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { analyticsAPI } from "../api/analytics";

// Palette colours for charts (replaces default Tailwind colours).
const CHART_NAVY = "#1E2A44";
const CHART_BRASS = "#B08D57";
const CHART_SLATE = "#6E6A62";
const CHART_GREEN = "#2F6B4F";
const CHART_RED = "#9B2C2C";

const SENTIMENT_COLORS = {
  positive: CHART_GREEN,
  neutral: CHART_SLATE,
  negative: CHART_RED,
};

const statuses = [
  { key: "open", label: "Open", variant: "primary" },
  { key: "in_progress", label: "In Progress", variant: "warning" },
  { key: "resolved", label: "Resolved", variant: "success" },
  { key: "closed", label: "Closed", variant: "default" },
];

const rangeOptions = [
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
];

const STATUS_BADGE = {
  open: "primary",
  in_progress: "warning",
  resolved: "success",
  closed: "default",
};

// Coloured dot for stat-card status indicator (replaces duplicate badge).
const STATUS_DOT_COLOR = {
  open: "#1E2A44",
  in_progress: "#B08D57",
  resolved: "#2F6B4F",
  closed: "#6E6A62",
};

// Styled tooltip for Recharts charts (module level so Recharts recognises it).
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const entry = payload[0];
    const seriesColor = entry.color || entry.payload?.fill || "#B08D57";
    return (
      <div className="rounded-lg border border-border bg-white shadow-soft p-2 text-xs text-ink">
        <p className="font-semibold mb-1">{label ?? entry.name}</p>
        <p className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: seriesColor }} />
          {entry.value}
        </p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Only admins fetch the analytics API (admin-only on the server).
  const [analytics, setAnalytics] = useState(null);
  const [summary, setSummary] = useState(null);
  const [range, setRange] = useState("30");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summaryRes = await analyticsAPI.getDashboardSummary();
      setSummary(summaryRes.data.data);

      if (user.role === "admin") {
        const analyticsRes = await analyticsAPI.getAnalytics(range);
        setAnalytics(analyticsRes.data.data);
      } else {
        setAnalytics(null);
      }
    } catch {
      setError("Failed to load dashboard data. Please try again.");
      toast({ type: "error", message: "Failed to load dashboard data" });
    } finally {
      setLoading(false);
    }
  }, [range, user.role, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRetry = () => {
    fetchData();
  };

  const categoryData = useMemo(
    () =>
      Object.entries(analytics?.byCategory || {}).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
    [analytics?.byCategory]
  );

  const priorityData = useMemo(
    () =>
      Object.entries(analytics?.byPriority || {}).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
    [analytics?.byPriority]
  );

  const sentimentData = useMemo(
    () =>
      Object.entries(analytics?.bySentiment || {}).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
      })),
    [analytics?.bySentiment]
  );

  const dailyData = useMemo(() => analytics?.daily || [], [analytics?.daily]);

  // Admin view — analytics-based stat cards, charts, range selector.
  if (user.role === "admin") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-ink">Dashboard</h2>
            <p className="mt-1 text-sm text-muted-ink">
              Welcome back, {user.name || "there"}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="label-caps">Range</span>
            <div className="flex overflow-hidden p-0.5 rounded-xl border border-border bg-surface">
              {rangeOptions.map((opt) => (
                <Button
                  key={opt.value}
                  variant={range === opt.value ? "primary" : "ghost"}
                  size="sm"
                  className={`rounded-lg ${range !== opt.value ? "text-muted-ink" : ""}`}
                  onClick={() => setRange(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <Card key={i} className="p-6">
                <div className="flex flex-col items-center justify-center h-32">
                  <Skeleton width="40%" height="1.5rem" className="mb-3" />
                  <Skeleton width="20%" height="1rem" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-center py-12 text-center">
            <EmptyState
              icon={<AlertTriangle className="h-10 w-10 text-danger" />}
              title="Something went wrong"
              description={error}
              action={
                <Button
                  variant="outline"
                  onClick={handleRetry}
                  startIcon={<RefreshCw size={18} />}
                >
                  Retry
                </Button>
              }
            />
          </div>
        )}

        {!loading && !error && analytics && (
          <>
            {/* Stat cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-6">
              <Card className="p-6 self-start stat-card">
                <p className="label-caps mb-2">Total tickets</p>
                <div className="mt-1 text-4xl font-bold font-serif stat-number text-ink">
                  {analytics.totals.all ?? 0}
                </div>
              </Card>
              <Card className="p-6 self-start stat-card">
                <p className="label-caps mb-2">Open</p>
                <div className="mt-1 text-4xl font-bold font-serif stat-number text-brand-navy">
                  {analytics.totals.open ?? 0}
                </div>
              </Card>
              <Card className="p-6 self-start stat-card">
                <p className="label-caps mb-2">In progress</p>
                <div className="mt-1 text-4xl font-bold font-serif stat-number text-brand-navy">
                  {analytics.totals.in_progress ?? 0}
                </div>
              </Card>
              <Card className="p-6 self-start stat-card">
                <p className="label-caps mb-2">Resolved</p>
                <div className="mt-1 text-4xl font-bold font-serif stat-number text-brand-navy">
                  {analytics.totals.resolved ?? 0}
                </div>
              </Card>
              <Card className="p-6 self-start stat-card">
                <p className="label-caps mb-2">Avg resolution time</p>
                <div className="mt-1 text-4xl font-bold font-serif stat-number text-brand-navy">
                  {analytics.averageResolutionHours ?? 0} hrs
                </div>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Category bar chart */}
              <Card className="lg:col-span-2 p-6">
                <h3 className="font-serif text-sm font-semibold text-ink mb-4">
                  Tickets by category
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E2D9" />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={80} axisLine={false} tickLine={false} />
                      <Tooltip
                        content={<CustomTooltip />}
                        cursor={{ fill: "transparent" }}
                      />
                      <Bar dataKey="value" fill={CHART_NAVY} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Priority bar chart */}
              <Card className="p-6">
                <h3 className="font-serif text-sm font-semibold text-ink mb-4">
                  Tickets by priority
                </h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priorityData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7E2D9" />
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={80} axisLine={false} tickLine={false} />
                      <Tooltip content={<CustomTooltip />} cursor={{ fill: "transparent" }} />
                      <Bar dataKey="value" fill={CHART_BRASS} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {/* Sentiment donut */}
              <Card className="p-6">
                <h3 className="font-serif text-sm font-semibold text-ink mb-4">
                  Sentiment
                </h3>
                <div className="h-64 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Tooltip content={<CustomTooltip />} />
                      <Pie
                        data={sentimentData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={80}
                        outerRadius={100}
                        fill="#888"
                        labelLine={false}
                        label={{ position: "outside", fill: CHART_SLATE, fontSize: 12 }}
                      >
                        {sentimentData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={SENTIMENT_COLORS[entry.name.toLowerCase()]}
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            {/* Tickets per day line chart */}
            <Card className="p-6">
              <h3 className="font-serif text-sm font-semibold text-ink mb-4">
                Tickets created per day
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E2D9" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis hide />
                    <Tooltip content={<CustomTooltip />} cursor={{ stroke: "#E7E2D9" }} />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke={CHART_NAVY}
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </>
        )}
      </div>
    );
  }

  // Agent view — dashboard summary only (no analytics).
  if (user.role === "agent") {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-ink">Dashboard</h2>
          <p className="mt-1 text-sm text-muted-ink">
            Welcome back, {user.name || "there"}.
          </p>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <Card key={i} className="p-6">
                <div className="flex flex-col items-center justify-center h-32">
                  <Skeleton width="40%" height="1.5rem" className="mb-3" />
                  <Skeleton width="20%" height="1rem" />
                </div>
              </Card>
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center justify-center py-12 text-center">
            <EmptyState
              icon={<AlertTriangle className="h-10 w-10 text-danger" />}
              title="Something went wrong"
              description={error}
              action={
                <Button
                  variant="outline"
                  onClick={handleRetry}
                  startIcon={<RefreshCw size={18} />}
                >
                  Retry
                </Button>
              }
            />
          </div>
        )}

        {!loading && !error && summary && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Unassigned open tickets */}
            <Card className="p-6 self-start stat-card">
              <p className="label-caps mb-2">Unassigned open tickets</p>
              <div className="mt-1 flex items-end gap-1">
                <span className="text-4xl font-bold font-serif stat-number text-ink">
                  {summary.unassignedOpen ?? 0}
                </span>
              </div>
              <div className="mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/tickets?status=open&assignedAgent=unassigned")}
                  startIcon={<Ticket className="h-4 w-4" />}
                >
                  View
                </Button>
              </div>
            </Card>

            {/* My tickets by status */}
            <Card className="p-6 self-start stat-card">
              <p className="label-caps mb-2">My tickets</p>
              <div className="space-y-3">
                {statuses.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-ivory cursor-pointer group"
                    onClick={() =>
                      navigate(`/tickets?status=${s.key}&assignedAgent=me`)
                    }
                  >
                    <span className="text-xs text-muted-ink">{s.label}</span>
                    <Badge variant={s.variant}>
                      {summary.myTickets[s.key] ?? 0}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            {/* Urgent open tickets */}
            <Card className="p-6 self-start stat-card">
              <p className="label-caps mb-2">Urgent open tickets</p>
              <div className="mt-1 flex items-end gap-1">
                <span className="text-4xl font-bold font-serif text-brand-navy">
                  {summary.urgentOpen ?? 0}
                </span>
              </div>
              <div className="mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/tickets?status=open&priority=urgent")}
                  startIcon={<AlertTriangle className="h-4 w-4" />}
                >
                  View
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  // Customer view — dashboard summary only.
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl font-bold text-ink">Dashboard</h2>
        <p className="mt-1 text-sm text-muted-ink">
          Welcome back, {user.name || "there"}.
        </p>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-6">
              <div className="flex flex-col items-center justify-center h-32">
                <Skeleton width="40%" height="1.5rem" className="mb-3" />
                <Skeleton width="20%" height="1rem" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {statuses.map((s) => (
            <Card key={s.key} className="p-6 stat-card">
              <p className="label-caps mb-2">{s.label}</p>
              <div className="mt-1 flex items-end gap-1">
                <span className="text-4xl font-bold font-serif stat-number text-ink">
                  {summary.counts[s.key] ?? 0}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}

      {!loading && !error && summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col self-start p-6 rounded-2xl border border-border bg-surface">
            <div>
              <h3 className="font-serif text-lg font-semibold text-ink mb-2">
                Need help?
              </h3>
              <p className="text-sm text-muted-ink">
                Create a new support ticket and track its progress.
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button
                variant="primary"
                onClick={() => navigate("/tickets/new")}
                className="w-full"
                disabled={loading}
              >
                <Plus className="h-4 w-4 mr-2" /> Create ticket
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate("/tickets")}
                className="w-full"
                disabled={loading}
              >
                <ArrowRight className="h-4 w-4 mr-2" /> View my tickets
              </Button>
            </div>
          </div>

          <Card className="p-6">
            <h3 className="font-serif text-sm font-semibold text-ink mb-4">
              Recent tickets
            </h3>
            {loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} width="100%" height="2rem" className="rounded-2xl" />
                ))}
              </div>
            ) : summary.recentTickets && summary.recentTickets.length > 0 ? (
              <div className="space-y-3">
                {summary.recentTickets.map((t) => (
                  <div
                    key={t._id}
                    className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-ivory transition-colors"
                  >
                    <div>
                      <Link
                        to={`/tickets/${t._id}`}
                        className="font-medium text-brand-text hover:underline"
                      >
                        {t.subject}
                      </Link>
                      <p className="text-xs text-muted-ink">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[t.status]}>
                      {t.status.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Ticket className="h-10 w-10 text-muted-ink" />}
                title="No recent tickets"
                description="You haven't created any tickets yet."
                action={
                  <Button variant="primary" onClick={() => navigate("/tickets/new")}>
                    <Plus className="h-4 w-4 mr-2" /> Create ticket
                  </Button>
                }
              />
            )}
          </Card>
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center justify-center py-12 text-center">
          <EmptyState
            icon={<AlertTriangle className="h-10 w-10 text-danger" />}
            title="Something went wrong"
            description={error}
            action={
              <Button
                variant="outline"
                onClick={handleRetry}
                startIcon={<RefreshCw size={18} />}
              >
                Retry
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}
