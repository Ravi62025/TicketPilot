import api from "./auth";

const ticketAPI = {
  list: (params) =>
    api.get("/api/tickets", { params }),
  get: (id) => api.get(`/api/tickets/${id}`),
  create: (data) => api.post("/api/tickets", data),
  update: (id, data) => api.patch(`/api/tickets/${id}`, data),
  agents: () => api.get("/api/tickets/agents"),
  messages: {
    list: (ticketId) => api.get(`/api/tickets/${ticketId}/messages`),
  },
  // Agent/admin: generate an AI reply draft for a ticket conversation
  generateAIDraft: (id, config) => api.post(`/api/tickets/${id}/ai-reply-draft`, {}, config),
};

export { ticketAPI };
export default ticketAPI;
