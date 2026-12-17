import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Handler for 401 responses: set from AuthContext so the API client can redirect
// to login with a toast when a session ends (e.g. user deactivated while logged in).
let onUnauthorized = () => {};
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response && error.response.status === 401) {
      onUnauthorized(error.response.data?.message, error.config?.url);
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/api/auth/register", data),
  login: (data) => api.post("/api/auth/login", data),
  logout: () => api.post("/api/auth/logout"),
  me: () => api.get("/api/auth/me"),
  setUnauthorizedHandler: (handler) => {
    onUnauthorized = handler;
  },
};

export default api;
