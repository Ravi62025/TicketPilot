import { useState, useCallback, useEffect } from "react";
import { RefreshCw, Trash2, FileText, Send } from "lucide-react";
import Button from "./Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ticketAPI } from "../api/tickets";

/**
 * AI Reply Draft box for agents and admins.
 *
 * - Generates a draft reply from relevant help-article chunks + conversation context.
 * - Shows the draft in an editable box with source article titles.
 * - Provides Regenerate and Discard actions.
 * - Never sends automatically: agent clicks "Use this reply" to place the draft
 *   into the chat composer, then edits and sends with the normal Send button.
 * - Loading, error, and retry states. 20-second client timeout.
 * - Server enforces role (agent/admin) and 20 drafts/hour/user rate limit.
 * - Never logs ticket text, messages, drafts, or API keys.
 */
export default function DraftBox({ ticketId, onDraftReady }) {
  const { user } = useAuth();
  const { toast } = useToast();

  const isStaff = user && (user.role === "agent" || user.role === "admin");

  const [draft, setDraft] = useState("");
  const [sources, setSources] = useState([]);
  const [noRelevant, setNoRelevant] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  // Reset the draft box and notice when the user opens a different ticket.
  useEffect(() => {
    setDraft("");
    setSources([]);
    setNoRelevant(false);
    setError(null);
  }, [ticketId]);

  const handleGenerate = useCallback(async () => {
    if (!isStaff) return;
    // Clear any previous notice/error before generating again.
    setDraft("");
    setSources([]);
    setNoRelevant(false);
    setError(null);
    setGenerating(true);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await ticketAPI.generateAIDraft(ticketId, {
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (res.data.noRelevant) {
        setDraft("");
        setSources([]);
        setNoRelevant(true);
        return;
      }

      setDraft(res.data.draft || "");
      setSources(res.data.sources || []);
      setNoRelevant(false);
    } catch (err) {
      clearTimeout(timeoutId);

      if (err.name === "AbortError") {
        const msg = "AI took too long, try again.";
        setError(msg);
        toast({ type: "error", message: msg });
        return;
      }

      const msg =
        err.response?.data?.message ||
        (err.response?.status === 429
          ? "Too many drafts. Slow down."
          : "Failed to generate draft. Please try again.");
      setError(msg);
      toast({ type: "error", message: msg });
    } finally {
      setGenerating(false);
    }
  }, [ticketId, isStaff, toast]);

  const handleDiscard = useCallback(() => {
    setDraft("");
    setSources([]);
    setNoRelevant(false);
    setError(null);
  }, []);

  const isDraftPlaceholder = draft.trim().toLowerCase() === "no relevant article found";

  if (!isStaff) return null;

  return (
    <div className="space-y-3">
      <Button
        variant="outline"
        size="sm"
        onClick={handleGenerate}
        disabled={generating}
        loading={generating}
      >
        {generating ? "Generating…" : "Generate reply"}
      </Button>

      {noRelevant && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-warning-tint text-warning text-sm border border-warning-border">
          <span className="mt-0.5">⚠</span>
          <span>No relevant article found. Write a reply manually or add a help article.</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-danger-tint text-danger text-sm border border-danger-border">
          <span className="mt-0.5">⚠</span>
          <span>{error}</span>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerate}
            disabled={generating}
            className="ml-auto mt-1"
          >
            <RefreshCw className="h-3 w-3 mr-1" /> Retry
          </Button>
        </div>
      )}

      <div className="relative">
        <textarea
          className="block w-full rounded-xl border border-border bg-white text-brand-text placeholder-muted-ink focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-colors px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words"
          rows={6}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={generating}
          placeholder={generating ? "Generating draft…" : "Click Generate reply to create an AI draft"}
        />
      </div>

      {sources.length > 0 && (
        <div className="flex items-start gap-2 text-xs text-muted-ink">
          <span className="font-medium">Sources:</span>
          {sources.map((s) => (
            <span key={s.id} className="flex items-center gap-1">
              <FileText className="h-3 w-3" /> {s.title}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-end justify-end gap-2 pt-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleDiscard}
          disabled={!draft && !sources.length && !error}
          className="w-36"
        >
          <Trash2 className="h-3 w-3 mr-1" /> Discard
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => {
            if (!draft.trim() || isDraftPlaceholder) return;
            onDraftReady({ text: draft, id: Date.now() });
          }}
          disabled={!draft.trim() || isDraftPlaceholder || generating}
          loading={generating}
          className="w-36"
        >
          <Send className="h-3 w-3 mr-1" /> Use this reply
        </Button>
      </div>
    </div>
  );
}
