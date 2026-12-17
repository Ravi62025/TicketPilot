import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authAPI } from "../api/auth";
import { useToast } from "./ToastContext";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  const loadUser = useCallback(async () => {
    try {
      const res = await authAPI.me();
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // A 401 from any API call while logged in ends the session: redirect to login.
  // Skips the auth endpoints themselves (/api/auth/me, login, register, logout)
  // so logged-out visitors never see a spurious toast or redirect.
  const AUTH_PATHS = ["/api/auth/me", "/api/auth/login", "/api/auth/register", "/api/auth/logout"];

  useEffect(() => {
    authAPI.setUnauthorizedHandler((message, requestUrl) => {
      if (!user) return;
      if (requestUrl && AUTH_PATHS.some((p) => requestUrl.endsWith(p))) return;
      setUser(null);
      const msg = message && message.includes("deactivated")
        ? message
        : "Your session has ended";
      toast({ type: "info", message: msg });
      navigate("/login", { replace: true });
    });
    return () => {
      authAPI.setUnauthorizedHandler(() => {});
    };
  }, [user, toast, navigate]);

  const login = async (data) => {
    const res = await authAPI.login(data);
    setUser(res.data.user);
    toast({ type: "success", message: "Welcome back!" });
    return res.data;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    setUser(res.data.user);
    toast({ type: "success", message: "Account created successfully" });
    return res.data;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // ignore errors on logout
    }
    setUser(null);
    toast({ type: "info", message: "Logged out" });
  };

  const value = { user, loading, login, register, logout, isAuthenticated: !!user };

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
