import api from "./auth";

export const usersAPI = {
  list: (params) => api.get("/api/users", { params }),
  create: (data) => api.post("/api/users", data),
  toggleStatus: (id, isActive) => api.patch(`/api/users/${id}/status`, { isActive }),
};

export default usersAPI;
