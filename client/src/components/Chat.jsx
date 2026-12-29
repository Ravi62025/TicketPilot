import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Send, User as UserIcon, Clock, MessageCircle } from "lucide-react";
import Button from "./Button";
import MessageBubble from "./MessageBubble";
import { useAuth } from "../context/AuthContext";
import {
  connectSocket,
  disconnectSocket,
  joinTicket,
  leaveTicket,
  sendMessage,
  typing,
  stopTyping,
  isSocketConnected,
  on,
  off,
} from "../api/socket";
import { ticketAPI } from "../api/tickets";

/**
 * Real-time chat for a ticket.
 *
 * - Fetches conversation history on mount (messages survive refresh).
 * - Authenticates Socket.io via the httpOnly JWT cookie (withCredentials).
 * - Joins the ticket room only in the connect handler (runs if already connected);
 *   no redundant initial joinTicket call.
 * - Fixed-height (~480px) scrollable message list; scrolls to the bottom after
 *   history loads and whenever messages change (effect on messages.length).
 * - Broadcasts new messages to the room and persists them via REST.
 * - Throttles typing to at most one event every 2 seconds; sends stopTyping
 *   after 2 seconds idle and when a message is sent.
 * - Send failures show the server's message and keep the typed text.
 * - Groups consecutive messages from the same sender, shows date separators
 *   (Today, Yesterday), and dedupes messages. Removes listeners on
 *   unmount/leave and clears stale typing.
 */
export default function Chat({ ticketId, className = "", draft = null }) {
  const { user } = useAuth();
  const messagesContainerRef = useRef(null);
  const composerRef = useRef(null);
  const typingTimeoutsRef = useRef({});
  const typingThrottleTimeoutRef = useRef(null);
  const typingStopTimeoutRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Whenever the parent supplies a new draft (identified by a changing draft.id),
  // replace the composer text with it, focus the composer, move the cursor to the
  // start and scroll the textarea to the top so the greeting is visible first.
  useEffect(() => {
    if (!draft) return;
    setInput(draft.text || "");
    const el = composerRef.current;
    if (el) {
      el.focus();
      el.setSelectionRange(0, 0);
      el.scrollTop = 0;
    }
  }, [draft]);

  // Scroll the message list container to the bottom (no page-level scrollIntoView).
  const scrollToBottom = useCallback(() => {
    const container = messagesContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, []);

  // Load conversation history from the server (survives refresh).
  const loadMessages = async () => {
    try {
      const res = await ticketAPI.messages.list(ticketId);
      setMessages(res.data.data || []);
    } catch {
      setError("Failed to load conversation history");
    } finally {
      setLoading(false);
    }
  };

  // Scroll to the bottom whenever the messages list changes (after history loads,
  // after a send, or when newMessage arrives).
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    loadMessages();
  }, [ticketId]);

  // Socket.io connection + room join. Join only in the connect handler so the join
  // runs whether the socket is freshly connected or already connected; there is no
  // separate initial joinTicket call.
  useEffect(() => {
    if (!user) return;

    connectSocket();

    // Rejoin the ticket room and reload history whenever the socket connects
    // (covers both initial connect and reconnect after a drop).
    const handleConnect = async () => {
      const result = await joinTicket(ticketId);
      if (!result.success) {
        setError("You do not have access to this conversation.");
        return;
      }
      await loadMessages();
    };

    if (isSocketConnected()) {
      handleConnect();
    }
    on("connect", handleConnect);

    // Listen for incoming messages from other participants (deduped by _id).
    on("newMessage", (message) => {
      if (!message || !message._id) return;
      setMessages((prev) => {
        const exists = prev.some((m) => m._id === message._id);
        if (exists) return prev;
        return [...prev, message];
      });
    });

    // Typing indicators.
    on("typing", ({ userId, userName }) => {
      if (userId === user.id) return;
      if (typingTimeoutsRef.current[userId]) {
        clearTimeout(typingTimeoutsRef.current[userId]);
      }
      setTypingUsers((prev) => ({ ...prev, [userId]: userName }));
      typingTimeoutsRef.current[userId] = setTimeout(() => {
        setTypingUsers((prev) => {
          const next = { ...prev };
          delete next[userId];
          return next;
        });
        typingTimeoutsRef.current[userId] = null;
      }, 3000);
    });
    on("stopTyping", ({ userId }) => {
      if (typingTimeoutsRef.current[userId]) {
        clearTimeout(typingTimeoutsRef.current[userId]);
        typingTimeoutsRef.current[userId] = null;
      }
      setTypingUsers((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });

    return () => {
      off("newMessage");
      off("typing");
      off("stopTyping");
      off("connect", handleConnect);
      leaveTicket();
      Object.values(typingTimeoutsRef.current).forEach((t) =>
        t && clearTimeout(t)
      );
      typingTimeoutsRef.current = {};
      if (typingThrottleTimeoutRef.current) {
        clearTimeout(typingThrottleTimeoutRef.current);
        typingThrottleTimeoutRef.current = null;
      }
      if (typingStopTimeoutRef.current) {
        clearTimeout(typingStopTimeoutRef.current);
        typingStopTimeoutRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId, user]);

  // Disconnect on logout/unmount.
  useEffect(() => {
    return () => disconnectSocket();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setError(null);

    try {
      const { success, message } = await sendMessage({
        ticketId,
        body: input.trim(),
      });
      if (success && message) {
        setInput("");
        stopTyping(ticketId);
        setMessages((prev) => {
          const exists = prev.some((m) => m._id === message._id);
          if (exists) return prev;
          return [...prev, message];
        });
      } else if (!success && message) {
        // Server replied with success: false — show its message, keep the text.
        setError(typeof message === "string" ? message : message.message || "Failed to send message");
      } else if (!success) {
        setError("Failed to send message");
      }
    } catch (err) {
      // Show the server's message and keep the typed text.
      setError(err?.message || "Failed to send message");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  const handleTyping = () => {
    // Throttle typing events to at most one every 2 seconds.
    if (typingThrottleTimeoutRef.current) return;
    typing(ticketId);
    typingThrottleTimeoutRef.current = setTimeout(() => {
      typingThrottleTimeoutRef.current = null;
    }, 2000);

    // Send stopTyping after 2 seconds without typing.
    if (typingStopTimeoutRef.current) clearTimeout(typingStopTimeoutRef.current);
    typingStopTimeoutRef.current = setTimeout(() => {
      stopTyping(ticketId);
    }, 2000);
  };

  const handleStopTyping = () => {
    stopTyping(ticketId);
  };

  const typingList = Object.values(typingUsers);
  const isLoading = loading;

  // Group consecutive messages from the same sender into visual groups, and
  // insert a date separator ("Today", "Yesterday", or a full date) whenever
  // the calendar day changes.
  const groups = useMemo(() => {
    const result = [];
    let prevDayKey = null;
    let prevSenderId = null;

    messages.forEach((message) => {
      const date = new Date(message.createdAt);
      const dayKey = date.toDateString();
      const isNewDay = dayKey !== prevDayKey;

      if (isNewDay) {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        let label;
        if (dayKey === today.toDateString()) label = "Today";
        else if (dayKey === yesterday.toDateString()) label = "Yesterday";
        else
          label = date.toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
        result.push({ type: "date", label });
        prevDayKey = dayKey;
      }

      const senderId = message.sender ? message.sender._id : null;
      const showSender = isNewDay || senderId !== prevSenderId;
      result.push({ type: "message", message, showSender });
      prevSenderId = senderId;
    });

    return result;
  }, [messages]);

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Messages area: fixed height with scrolling inside the container. */}
      <div
        ref={messagesContainerRef}
        className="h-[480px] overflow-y-auto p-4 space-y-3 bg-brand-bg flex-shrink-0"
      >
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-full text-muted-ink text-sm">
            <Clock className="h-6 w-6 mb-2" />
            Loading conversation…
          </div>
        )}
        {!isLoading && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-muted-ink text-sm">
            <MessageCircle className="h-6 w-6 mb-2" />
            No messages yet. Start the conversation.
          </div>
        )}
        {!isLoading && messages.length > 0 && (
          <>
            {groups.map((group, i) => {
              if (group.type === "date") {
                return (
                  <div key={`date-${i}`} className="flex justify-center mb-1">
                    <span className="text-xs text-muted-ink bg-ivory px-3 py-1 rounded-full">
                      {group.label}
                    </span>
                  </div>
                );
              }
              return (
                <MessageBubble
                  key={`msg-${group.message._id}`}
                  message={group.message}
                  me={user}
                  showSender={group.showSender}
                />
              );
            })}
          </>
        )}
        {typingList.length > 0 && (
          <div className="flex items-center gap-2 text-muted-ink text-xs italic">
            <UserIcon className="h-3 w-3" />
            {typingList.join(", ")} {typingList.length === 1 ? "is typing" : "are typing"}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-xl bg-danger-tint text-danger text-sm border border-danger-border">
            {error}
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="px-4 py-3 border-t border-border bg-white">
        <form onSubmit={handleSend} className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <textarea
              ref={composerRef}
              rows={1}
              placeholder="Type a message…"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                handleTyping();
              }}
              onBlur={handleStopTyping}
              onKeyDown={handleKeyDown}
              disabled={!user}
              className="block w-full rounded-xl border border-border bg-white text-ink placeholder-muted-ink focus:border-brand-brass focus:ring-1 focus:ring-brand-brass focus:outline-none transition-colors px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-rows resize-none overflow-y-auto composer-scrollbar"
              style={{ height: "100px" }}
            />
            <Button
              variant="primary"
              type="submit"
              className="h-11 w-11 p-0"
              disabled={!input.trim() || !user}
              aria-label="Send message"
            >
              <Send className="h-5 w-5 text-white" />
            </Button>
          </div>
          <p className="text-xs text-muted-ink mt-1">
            Enter to send · Shift+Enter for new line
          </p>
        </form>
      </div>
    </div>
  );
}
