import api from "./auth";

const articleAPI = {
  // Public: list published articles
  list: (params) => api.get("/api/help-articles", { params }),
  // Public: get a single published article
  get: (id) => api.get(`/api/help-articles/${id}`),
  // Public: semantic search
  search: (q, limit) => api.get("/api/help-articles/search", { params: { q, limit } }),

  // Admin: list all articles (published + unpublished)
  adminList: (params) => api.get("/api/help-articles/admin", { params }),
  // Admin: create
  create: (data) => api.post("/api/help-articles", data),
  // Admin: update
  update: (id, data) => api.patch(`/api/help-articles/${id}`, data),
  // Admin: delete
  remove: (id) => api.delete(`/api/help-articles/${id}`),
};

export { articleAPI };
export default articleAPI;
