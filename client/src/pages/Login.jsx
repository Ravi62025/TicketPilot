import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, ShieldCheck, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.email) newErrors.email = "Email is required";
    if (!formData.password) newErrors.password = "Password is required";
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSubmitting(true);
    try {
      await login({ email: formData.email, password: formData.password });
      navigate("/");
    } catch (error) {
      const data = error.response?.data;
      if (data?.errors) {
        const fieldErrors = {};
        data.errors.forEach((err) => {
          fieldErrors[err.path] = err.msg;
        });
        setErrors(fieldErrors);
      } else {
        toast({
          type: "error",
          message: data?.message || "Login failed",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen">
      {/* Left: product introduction */}
      <div className="hidden md:flex w-1/2 bg-brand-navy flex-col items-center justify-center p-12 text-white">
        <ShieldCheck className="w-16 h-16 mb-6 opacity-90" />
        <h1 className="text-3xl font-bold mb-4 text-center">TicketPilot</h1>
        <p className="text-lg text-brand-brass/90 text-center leading-relaxed max-w-md mb-8">
          AI-powered customer support desk. Create tickets, chat with agents, and
          review AI reply drafts — all in one modern workspace.
        </p>
        <div className="grid grid-cols-3 gap-6 text-brand-brass/90">
          <div>
            <p className="text-sm font-semibold">Tickets</p>
            <p className="text-xs opacity-70">Track every issue</p>
          </div>
          <div>
            <p className="text-sm font-semibold">AI Drafts</p>
            <p className="text-xs opacity-70">Smart reply suggestions</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Analytics</p>
            <p className="text-xs opacity-70">Team performance at a glance</p>
          </div>
        </div>
      </div>

      {/* Right: sign-in form */}
      <div className="flex-1 flex items-center justify-center bg-brand-bg p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <ShieldCheck className="mx-auto h-10 w-10 text-brand-brass mb-3" />
            <h2 className="text-2xl font-bold text-brand-text text-center">Sign in</h2>
            <p className="text-center text-slate-500">
              Welcome back to TicketPilot
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  name="email"
                  type="email"
                  placeholder="name@company.com"
                  className={`pl-10 ${errors.email ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-danger">{errors.email}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  className={`pl-10 ${errors.password ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-danger">{errors.password}</p>
              )}
            </div>
            <Button variant="primary" type="submit" loading={submitting} className="w-full" disabled={submitting}>
              Sign in <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{" "}
            <Link to="/register" className="text-brand-navy hover:text-brand-navy-hover font-medium">
              Register as a customer
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
