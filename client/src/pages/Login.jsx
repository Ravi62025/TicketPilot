import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, ShieldCheck, ArrowRight, Ticket, Sparkles, BarChart3 } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const FEATURES = [
  { Icon: Ticket, label: "Track every issue", text: "Create tickets and follow their progress from start to resolution." },
  { Icon: Sparkles, label: "Smart reply suggestions", text: "Agents draft AI-powered replies from your help articles." },
  { Icon: BarChart3, label: "Team performance at a glance", text: "Dashboards show volumes, resolution times and trends." },
];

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
      {/* Left: product introduction — deep navy with faint pattern */}
      <div className="hidden md:flex w-1/2 bg-brand-navy flex-col items-center justify-center p-12 text-white navy-pattern">
        <div className="flex items-center gap-3 mb-8">
          <ShieldCheck className="w-8 h-8 text-brand-brass" />
          <span className="font-serif text-2xl font-bold text-white tracking-tight">TicketPilot</span>
        </div>
        <h2 className="font-serif text-3xl xl:text-4xl font-bold text-white leading-tight max-w-md mb-12 text-left">
          Support, handled with care.
        </h2>
        <div className="space-y-6 max-w-md">
          {FEATURES.map((feature, i) => (
            <div key={i} className="flex items-start gap-4">
              <div className="mt-0.5 flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-white/10">
                <feature.Icon className="h-4 w-4 text-brand-brass" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">{feature.label}</p>
                <p className="text-xs text-ivory/80">{feature.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right: sign-in form — white form card */}
      <div className="flex-1 flex items-center justify-center bg-brand-bg p-8 md:p-12">
        <div className="flex w-full max-w-md flex-col items-center">
          <div className="md:hidden mb-6 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-brand-brass" />
            <span className="font-serif text-xl font-bold text-ink tracking-tight">TicketPilot</span>
          </div>
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface shadow-soft p-8">
            <div className="mb-8">
            <ShieldCheck className="mx-auto h-10 w-10 text-brand-brass mb-3" />
            <h2 className="font-serif text-2xl font-bold text-ink text-center tracking-tight">Sign in</h2>
            <p className="mt-2 text-center text-sm text-muted-ink">
              Welcome back to TicketPilot
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block label-caps mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-ink" />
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
              <label className="block label-caps mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-ink" />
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

          <p className="mt-8 text-center text-sm text-muted-ink">
            Don't have an account?{" "}
            <Link to="/register" className="text-brand-navy hover:text-brand-navy-hover font-medium">
              Register as a customer
            </Link>
          </p>
        </div>
      </div>
    </div>
    </div>
  );
}
