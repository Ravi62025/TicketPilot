const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Message = require("./models/Message");
const Ticket = require("./models/Ticket");

let io;

/** Extract a single cookie value from a Cookie header string. */
const getCookie = (cookieHeader, name) => {
  if (!cookieHeader) return null;
  const match = String(cookieHeader)
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${name}=`));
  return match ? match.split("=").slice(1).join("=") : null;
};

const MAX_BODY_LENGTH = 2000;

/** Disconnect all open sockets for a given user id (any role). Uses the
 * user:<id> room joined on connection instead of a tracked socket map. */
const disconnectUser = (userId) => {
  io.in(`user:${userId}`).disconnectSockets(true);
};

/**
 * Simple per-user rate limiter for socket events.
 * Fixed window: max `max` events per `windowMs` milliseconds per user id.
 */
const createRateLimiter = (max, windowMs) => {
  const buckets = new Map(); // userId => { count, resetAt }

  return (userId) => {
    const now = Date.now();
    let bucket = buckets.get(userId);
    if (!bucket || now > bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(userId, bucket);
    }
    bucket.count += 1;
    return bucket.count <= max;
  };
};

// 30 messages per minute per user
const sendMessageLimiter = createRateLimiter(30, 60 * 1000);
// 60 typing events per minute per user
const typingLimiter = createRateLimiter(60, 60 * 1000);

/** Ensure a callback exists; no-op when it is not a function. */
const safeCallback = (callback) => {
  return typeof callback === "function" ? callback : () => {};
};

/**
 * Attach Socket.io to the HTTP server.
 *
 * Authentication: JWT from the httpOnly cookie (sent automatically by
 * socket.io-client with `withCredentials: true`) or from
 * `socket.handshake.auth.token`.
 * Authorization: ticket access is checked before joining a room, and every
 * send/typing event requires the socket to be in that ticket's room.
 */
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  // Authentication middleware for every socket connection.
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        getCookie(socket.handshake.headers.cookie, "token");

      if (!token) {
        return next(new Error("Not authenticated"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const dbUser = await User.findById(decoded.id).select(
        "name email role isActive"
      );
      if (!dbUser) {
        return next(new Error("User not found"));
      }
      if (dbUser.isActive === false) {
        return next(new Error("Your account has been deactivated"));
      }
      socket.user = {
        id: dbUser._id.toString(),
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
      };
      next();
    } catch (_error) {
      return next(new Error("Invalid or expired token"));
    }
  });

  /** Verify the socket has joined the given ticket room. */
  const isInRoom = (socket, ticketId) =>
    socket.ticketRoom === `ticket:${ticketId}`;

  io.on("connection", (socket) => {
    const { user } = socket;
    socket.ticketRoom = null;
    // Join each socket to a room named after the user id so we can disconnect
    // all of a user's sockets at once when they are deactivated (any role).
    socket.join(`user:${socket.user.id}`);

    /**
     * Client asks to join a ticket's conversation room.
     * Access rules:
     *  - customers: only their own tickets
     *  - agents/admins: any ticket
     */
    socket.on("joinTicket", async (payload, callback) => {
      const done = safeCallback(callback);
      try {
        const ticketId =
          payload && typeof payload === "object" ? payload.ticketId : undefined;

        if (!ticketId || typeof ticketId !== "string") {
          return done({ success: false, message: "Invalid ticket id" });
        }

        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
          return done({ success: false, message: "Ticket not found" });
        }

        const hasAccess =
          user.role === "admin" ||
          user.role === "agent" ||
          String(ticket.customer) === String(user.id);

        if (!hasAccess) {
          return done({
            success: false,
            message: "Forbidden: you cannot join this conversation",
          });
        }

        if (socket.ticketRoom) socket.leave(socket.ticketRoom);
        socket.join(`ticket:${ticketId}`);
        socket.ticketRoom = `ticket:${ticketId}`;

        return done({ success: true, ticketId });
      } catch (_error) {
        return done({ success: false, message: "Server error" });
      }
    });

    /**
     * Client sends a new message. Requires being in the ticket's room.
     * Persists it, then broadcasts to the room.
     */
    socket.on("sendMessage", async (payload, callback) => {
      const done = safeCallback(callback);
      try {
        const ticketId =
          payload && typeof payload === "object" ? payload.ticketId : undefined;
        const body =
          payload && typeof payload === "object" ? payload.body : undefined;

        // Must be joined to the room before sending.
        if (!isInRoom(socket, ticketId)) {
          return done({
            success: false,
            message: "Not joined to this ticket's conversation",
          });
        }

        // Rate limit per user.
        if (!sendMessageLimiter(user.id)) {
          return done({
            success: false,
            message: "Too many messages. Slow down.",
          });
        }

        // Validate body.
        if (body === undefined || body === null || !String(body).trim()) {
          return done({ success: false, message: "Message body is required" });
        }
        const trimmed = String(body).trim();
        if (trimmed.length > MAX_BODY_LENGTH) {
          return done({
            success: false,
            message: `Message body must be ${MAX_BODY_LENGTH} characters or fewer`,
          });
        }

        const ticket = await Ticket.findById(ticketId);
        if (!ticket) {
          return done({ success: false, message: "Ticket not found" });
        }

        const hasAccess =
          user.role === "admin" ||
          user.role === "agent" ||
          String(ticket.customer) === String(user.id);

        if (!hasAccess) {
          return done({
            success: false,
            message: "Forbidden: you cannot message this ticket",
          });
        }

        const message = await Message.create({
          ticket: ticketId,
          sender: user.id,
          body: trimmed,
        });

        const populated = await Message.findById(message._id).populate(
          "sender",
          "name email role"
        );

        io.to(`ticket:${ticketId}`).emit("newMessage", populated);

        return done({ success: true, message: populated });
      } catch (_error) {
        console.error(_error);
        return done({ success: false, message: "Server error" });
      }
    });

    /**
     * Typing indicators (ephemeral, not persisted). Requires being in the room.
     */
    socket.on("typing", (payload, callback) => {
      const done = safeCallback(callback);
      try {
        const ticketId =
          payload && typeof payload === "object" ? payload.ticketId : undefined;

        if (!isInRoom(socket, ticketId)) {
          return done({ success: false, message: "Not joined to room" });
        }
        if (!typingLimiter(user.id)) {
          return done({ success: false, message: "Too many typing events" });
        }
        socket.to(`ticket:${ticketId}`).emit("typing", {
          userId: user.id,
          userName: user.name,
        });
        return done({ success: true });
      } catch (_error) {
        return done({ success: false, message: "Server error" });
      }
    });

    socket.on("stopTyping", (payload, callback) => {
      const done = safeCallback(callback);
      try {
        const ticketId =
          payload && typeof payload === "object" ? payload.ticketId : undefined;

        if (!isInRoom(socket, ticketId)) {
          return done({ success: false, message: "Not joined to room" });
        }
        socket.to(`ticket:${ticketId}`).emit("stopTyping", {
          userId: user.id,
        });
        return done({ success: true });
      } catch (_error) {
        return done({ success: false, message: "Server error" });
      }
    });

    /**
     * Client asks to leave the ticket conversation room.
     * Leaves the room and clears socket.ticketRoom, using safe callback handling.
     */
    socket.on("leaveTicket", (payload, callback) => {
      const done = safeCallback(callback);
      try {
        if (socket.ticketRoom) {
          socket.leave(socket.ticketRoom);
          socket.ticketRoom = null;
        }
        return done({ success: true });
      } catch (_error) {
        return done({ success: false, message: "Server error" });
      }
    });

    socket.on("disconnect", () => {
      if (socket.ticketRoom) socket.leave(socket.ticketRoom);
    });
  });

  return io;
}

function getIO() {
  if (!io) {
    throw new Error("Socket.io has not been initialized. Call initSocket first.");
  }
  return io;
}

module.exports = { initSocket, getIO, disconnectUser };
