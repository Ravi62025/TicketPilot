import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Ticket,
  User,
  Clock,
  Tag,
  Target,
  TrendingUp,
  Edit2,
  ShieldCheck,
} from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Input from "../components/Input";
import Select from "../components/Select";
import Chat from "../components/Chat";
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
const SENTIMENT_BADGE = {
  positive: "success",
  neutral: "default",
  negative: "danger",
};

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [ticket, setTicket] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});

  useEffect(() => {
    loadTicket();
    if (user?.role === "admin" || user?.role === "agent") {
      loadAgents();
    }
  }, [id, user]);

  const loadTicket = async () => {
    try {
      const res = await ticketAPI.get(id);
      setTicket(res.data.data);
      setDraft({
        ...res.data.data,
        assignedAgent: res.data.data.assignedAgent?._id || null,
      });
    } catch (error) {
      toast({ type: "error", message: "Failed to load ticket" });
      navigate("/tickets");
    } finally {
      setLoading(false);
    }
  };

  const loadAgents = async () => {
    try {
      const res = await ticketAPI.agents();
      setAgents(res.data.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleChange = (key, value) => {
    setDraft({ ...draft, [key]: value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const textFields = {
        subject: draft.subject,
        description: draft.description,
      };
      const staffFields = {
        status: draft.status,
        priority: draft.priority,
        category: draft.category,
        sentiment: draft.sentiment,
        assignedAgent: draft.assignedAgent || null,
      };

      // Customer: text only. Agent: staff fields only. Admin: everything.
      let payload = { ...textFields, ...staffFields };
      if (user.role === "customer") payload = textFields;
      if (user.role === "agent") payload = staffFields;

      const res = await ticketAPI.update(id, payload);
      setTicket(res.data.data);
      setDraft({
        ...res.data.data,
        assignedAgent: res.data.data.assignedAgent?._id || null,
      });
      setEditing(false);
      toast({ type: "success", message: "Ticket updated" });
    } catch (error) {
      toast({
        type: "error",
        message: error.response?.data?.message || "Update failed",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-full skeleton" />
          <div className="w-64 h-6 skeleton" />
        </div>
      </div>
    );
  }

  if (!ticket) return null;

  const isCustomer = user?.role === "customer";
  const isAgent = user?.role === "agent";
  const isAdmin = user?.role === "admin";
  const canEdit =
    isAdmin ||
    isAgent ||
    (isCustomer && ticket.status === "open" && ticket.customer._id === user.id);

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-brand-text">
            Ticket #{ticket._id.slice(-6)}
          </h1>
          <p className="text-slate-500 text-sm">
            {ticket.subject}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/tickets")}>
            <Ticket className="h-4 w-4 mr-2" /> Back to tickets
          </Button>
          {canEdit && !editing && (
            <Button variant="primary" onClick={() => setEditing(true)}>
              <Edit2 className="h-4 w-4 mr-2" /> {isAgent ? "Update" : "Edit"}
            </Button>
          )}
        </div>
      </div>

      {editing && canEdit ? (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {!isAgent && (
              <>
                <div className="col-span-full">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Subject
                  </label>
                  <Input
                    name="subject"
                    value={draft.subject}
                    onChange={(e) => handleChange("subject", e.target.value)}
                  />
                </div>
                <div className="col-span-full">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    name="description"
                    rows={5}
                    className="block w-full rounded-xl border border-slate-200 bg-white text-brand-text placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-colors px-4 py-3"
                    value={draft.description}
                    onChange={(e) => handleChange("description", e.target.value)}
                  />
                </div>
              </>
            )}

            {!isCustomer && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Status
                </label>
                <Select
                  value={draft.status}
                  onChange={(e) => handleChange("status", e.target.value)}
                >
                  {["open", "in_progress", "resolved", "closed"].map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {!isCustomer && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Priority
                </label>
                <Select
                  value={draft.priority}
                  onChange={(e) => handleChange("priority", e.target.value)}
                >
                  {["low", "medium", "high", "urgent"].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {!isCustomer && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Category
                </label>
                <Select
                  value={draft.category}
                  onChange={(e) => handleChange("category", e.target.value)}
                >
                  {["general", "billing", "technical", "feature", "bug"].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </Select>
              </div>
            )}
            {!isCustomer && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Sentiment
                </label>
                <Select
                  value={draft.sentiment}
                  onChange={(e) => handleChange("sentiment", e.target.value)}
                >
                  {["positive", "neutral", "negative"].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
            )}
            {(isAdmin || isAgent) && agents.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Assigned Agent
                </label>
                <Select
                  value={draft.assignedAgent || ""}
                  onChange={(e) =>
                    handleChange("assignedAgent", e.target.value || null)
                  }
                >
                  <option value="">Unassigned</option>
                  {agents.map((agent) => (
                    <option key={agent._id} value={agent._id}>
                      {agent.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          <div className="pt-4 flex justify-end gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                setDraft({
                  ...ticket,
                  assignedAgent: ticket.assignedAgent?._id || null,
                });
                setEditing(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save changes
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-brand-text mb-4">
                Description
              </h3>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                {ticket.description}
              </p>
            </Card>
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-brand-text mb-4">
                Activity
              </h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-brand-text">
                      Created {new Date(ticket.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-slate-500">
                      Ticket opened by {ticket.customer.name}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-brand-text">
                      Last updated {new Date(ticket.updatedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-brand-text mb-4">
                Conversation
              </h3>
              <Chat ticketId={ticket._id} />
            </Card>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <Card className="p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Ticket Info
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Badge variant={STATUS_BADGE[ticket.status]}>
                    {ticket.status.replace("_", " ")}
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Tag className="h-4 w-4 text-slate-400" />
                  <span className="font-medium">{ticket.priority}</span>
                  <Badge variant={PRIORITY_BADGE[ticket.priority]} className="ml-auto">
                    Priority
                  </Badge>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Target className="h-4 w-4 text-slate-400" />
                  <span>{ticket.category}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <TrendingUp className="h-4 w-4 text-slate-400" />
                  <Badge variant={SENTIMENT_BADGE[ticket.sentiment]}>
                    {ticket.sentiment}
                  </Badge>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                      <User className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-brand-text">
                        {ticket.customer.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ticket.customer.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center">
                      <ShieldCheck className="h-4 w-4 text-slate-500" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-brand-text">
                        {ticket.assignedAgent?.name || "Unassigned"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ticket.assignedAgent?.role || "No agent assigned"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}