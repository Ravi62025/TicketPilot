import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

let socket = null;

/**
 * Connect to the Socket.io server.
 * `withCredentials: true` makes the client send the httpOnly JWT cookie so the
 * server can authenticate the connection (matches the REST api setup).
 */
export const connectSocket = (token) => {
  if (socket) return socket;
  socket = io(API_URL, {
    withCredentials: true,
    transports: ["websocket", "polling"],
    auth: {
      token,
    },
  });
  return socket;
};

/** Disconnect the socket (e.g. on logout). */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

/** Whether the socket is currently connected. */
export const isSocketConnected = () => !!socket && socket.connected;

/** Join a ticket conversation room. Returns a promise resolving to { success, ticketId }. */
export const joinTicket = (ticketId) =>
  new Promise((resolve) => {
    socket.emit("joinTicket", { ticketId }, (res) => resolve(res));
  });

/** Leave the current ticket room via a server-handled "leaveTicket" event. */
export const leaveTicket = () =>
  new Promise((resolve) => {
    if (!socket) return resolve({ success: false });
    socket.emit("leaveTicket", {}, (res) => resolve(res));
  });

/** Send a message. Returns a promise resolving to { success, message }. */
export const sendMessage = ({ ticketId, body }) =>
  new Promise((resolve) => {
    socket.emit("sendMessage", { ticketId, body }, (res) => resolve(res));
  });

/** Emit typing indicator for a ticket room. */
export const typing = (ticketId) => {
  if (socket) socket.emit("typing", { ticketId });
};

/** Emit stop typing indicator for a ticket room. */
export const stopTyping = (ticketId) => {
  if (socket) socket.emit("stopTyping", { ticketId });
};

/** Subscribe to an event. */
export const on = (event, handler) => {
  if (socket) socket.on(event, handler);
};

/** Unsubscribe from an event. */
export const off = (event, handler) => {
  if (socket) socket.off(event, handler);
};

export default { connectSocket, disconnectSocket, joinTicket, leaveTicket, sendMessage, typing, stopTyping, on, off };
