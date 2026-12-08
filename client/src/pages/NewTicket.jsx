import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket, FileText, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import Select from "../components/Select";
import Card from "../components/Card";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ticketAPI } from "../api/tickets";

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "billing", label: "Billing" },
  { value: "technical", label: "Technical" },
  { value: "feature", label: "Feature Request" },
  { value: "bug", label: "Bug Report" },
];

export default function NewTicket() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    category: "general",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.subject) newErrors.subject = "Subject is required";
    else if (formData.subject.length > 200) {
      newErrors.subject = "Subject must be under 200 characters";
    }
    if (!formData.description) newErrors.description = "Description is required";
    else if (formData.description.length > 5000) {
      newErrors.description = "Description must be under 5000 characters";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSubmitting(true);
    try {
      const res = await ticketAPI.create({
        subject: formData.subject,
        description: formData.description,
        category: formData.category,
      });
      toast({ type: "success", message: res.data.message || "Ticket created" });
      navigate(`/tickets/${res.data.data._id}`);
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
          message: data?.message || "Failed to create ticket",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Ticket className="h-5 w-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-brand-text">New Ticket</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Subject
            </label>
            <Input
              name="subject"
              placeholder="What is this about?"
              className={errors.subject ? "border-danger focus:ring-danger focus:border-danger" : ""}
              value={formData.subject}
              onChange={handleChange}
            />
            {errors.subject && (
              <p className="mt-1 text-xs text-danger">{errors.subject}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              name="description"
              placeholder="Describe your issue in detail"
              rows={5}
              className={`block w-full rounded-xl border bg-white text-brand-text placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-colors disabled:bg-slate-50 disabled:cursor-not-allowed px-4 py-3 ${errors.description ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
              value={formData.description}
              onChange={handleChange}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-danger">{errors.description}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <Select
              name="category"
              value={formData.category}
              onChange={handleChange}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="pt-4 flex justify-end">
            <Button
              variant="primary"
              type="submit"
              loading={submitting}
              disabled={submitting}
            >
              Create ticket <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </form>

        <p className="mt-4 text-sm text-slate-500">
          This ticket will be created under your account ({user?.email}).
        </p>
      </Card>
    </div>
  );
}
