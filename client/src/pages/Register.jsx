import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, User, ShieldCheck, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.name) newErrors.name = "Full name is required";
    if (!formData.email) newErrors.email = "Email is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSubmitting(true);
    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      });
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
          message: data?.message || "Registration failed",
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
          Join TicketPilot as a customer. Create tickets, track their status, and
          chat with support agents — all from one place.
        </p>
        <div className="grid grid-cols-3 gap-6 text-brand-brass/90">
          <div>
            <p className="text-sm font-semibold">Create tickets</p>
            <p className="text-xs opacity-70">Report issues in seconds</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Live chat</p>
            <p className="text-xs opacity-70">Talk to your agent</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Help center</p>
            <p className="text-xs opacity-70">Self-service articles</p>
          </div>
        </div>
      </div>

      {/* Right: sign-up form */}
      <div className="flex-1 flex items-center justify-center bg-brand-bg p-8">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <ShieldCheck className="mx-auto h-10 w-10 text-brand-brass mb-3" />
            <h2 className="text-2xl font-bold text-brand-text text-center">
              Create account
            </h2>
            <p className="text-center text-slate-500">
              Join TicketPilot as a customer
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Full name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  name="name"
                  placeholder="Alex Rivera"
                  className={`pl-10 ${errors.name ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
                  value={formData.name}
                  onChange={handleChange}
                />
              </div>
              {errors.name && <p className="mt-1 text-xs text-danger">{errors.name}</p>}
            </div>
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
              <p className="mt-1 text-xs text-slate-500">
                Public registration creates a customer account.
              </p>
            </div>
            <Button variant="primary" type="submit" loading={submitting} className="w-full" disabled={submitting}>
              Create account <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link to="/login" className="text-brand-navy hover:text-brand-navy-hover font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
