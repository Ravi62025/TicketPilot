import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Ticket, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import Card from "../components/Card";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { ticketAPI } from "../api/tickets";

export default function NewTicket() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    subject: "",
    description: "",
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
      });
      toast({ type: "success", message: res.data.message || "Ticket created" });
      navigate(`/tickets/${res.data.data._id}`);
    } catch (error) {
      const data = error.response?.data;
      // Always surface a visible message for any server or network error.
      const serverMessage =
        data?.message ||
        (Array.isArray(data?.errors)
          ? data.errors.map((err) => err.msg).join("; ")
          : "") ||
        "Failed to create ticket";
      if (data?.errors) {
        const fieldErrors = {};
        data.errors.forEach((err) => {
          fieldErrors[err.path] = err.msg;
        });
        setErrors(fieldErrors);
      }
      toast({ type: "error", message: serverMessage });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <Ticket className="h-5 w-5 text-brand-navy" />
          <h2 className="text-xl font-bold text-brand-navy">New Ticket</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block label-caps mb-1.5">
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
            <p className="mt-1 text-xs text-muted-ink">
              A short subject helps the team route your ticket quickly.
            </p>
          </div>

          <div>
            <label className="block label-caps mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              placeholder="Describe your issue in detail"
              rows={5}
              className={`block w-full rounded-xl border bg-surface text-ink placeholder-muted-ink focus:border-brand-brass focus:ring-brand-brass focus:outline-none transition-colors disabled:bg-ivory disabled:cursor-not-allowed px-4 py-3 ${errors.description ? "border-danger focus:ring-danger focus:border-danger" : ""}`}
              value={formData.description}
              onChange={handleChange}
            />
            {errors.description && (
              <p className="mt-1 text-xs text-danger">{errors.description}</p>
            )}
            <p className="mt-1 text-xs text-muted-ink">
              Include steps to reproduce and any error messages you saw.
            </p>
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

        <p className="mt-4 text-sm text-muted-ink">
          The ticket will be classified automatically (category, priority,
          sentiment) and created under your account ({user?.email}).
        </p>
      </Card>
    </div>
  );
}
