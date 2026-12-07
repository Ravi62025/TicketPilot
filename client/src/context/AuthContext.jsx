import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { authAPI } from "../api/auth";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadUser = useCallback(async () => {
    try {
      const res = await authAPI.me();
      setUser(res.data.user);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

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
    } catch (error) {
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
