import api from "./auth";

export const analyticsAPI = {
  getAnalytics: (range) => api.get("/api/analytics", { params: { range } }),
  getDashboardSummary: () => api.get("/api/dashboard/summary"),
};

export default analyticsAPI;
