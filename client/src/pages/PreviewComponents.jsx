import {
  Ticket,
  Users,
  Headphones,
  MessageSquare,
  BarChart3,
  ShieldCheck,
  Clock,
  Plus,
} from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Skeleton from "../components/Skeleton";
import EmptyState from "../components/EmptyState";
import Input from "../components/Input";
import Select from "../components/Select";
import Modal from "../components/Modal";
import { useState } from "react";
import { useToast } from "../context/ToastContext";

const statuses = [
  { label: "Open", variant: "primary" },
  { label: "In Progress", variant: "warning" },
  { label: "Resolved", variant: "success" },
  { label: "Closed", variant: "default" },
];

export default function PreviewComponents() {
  const { toast, toasts } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleDemoToast = (type) => {
    toast({
      type,
      message: `This is a ${type} toast notification.`,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    toast({ type: "success", message: "Demo form submitted successfully!" });
    setModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-brand-text">Component Preview</h2>
        <p className="mt-1 text-slate-500">
          Temporary preview page showcasing all reusable components.
        </p>
      </div>

      {/* Buttons */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Buttons</h3>
        </div>
        <div className="card-body flex flex-wrap gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" loading>
            Loading
          </Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button variant="primary" size="sm" className="px-4">
            Small
          </Button>
          <Button variant="primary" size="lg" className="px-8">
            Large
          </Button>
        </div>
      </section>

      {/* Inputs & Selects */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Inputs & Select</h3>
        </div>
        <div className="card-body grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input placeholder="Full name" />
          <Input placeholder="Email" type="email" />
          <Input placeholder="Disabled input" disabled />
          <Select>
            <option value="">Select department</option>
            <option value="support">Support</option>
            <option value="billing">Billing</option>
            <option value="sales">Sales</option>
          </Select>
        </div>
      </section>

      {/* Cards & Badges */}
      <section className="card grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
        {statuses.map((s) => (
          <Card key={s.label} className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-brand-text">{s.label}</h4>
              <Badge variant={s.variant}>{s.label}</Badge>
            </div>
            <p className="text-sm text-slate-500">Ticket description example.</p>
          </Card>
        ))}
      </section>

      {/* Toast demo */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Toasts</h3>
        </div>
        <div className="card-body grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button
            variant="outline"
            onClick={() => handleDemoToast("success")}
          >
            Success
          </Button>
          <Button
            variant="outline"
            onClick={() => handleDemoToast("error")}
          >
            Error
          </Button>
          <Button
            variant="outline"
            onClick={() => handleDemoToast("warning")}
          >
            Warning
          </Button>
          <Button
            variant="outline"
            onClick={() => handleDemoToast("info")}
          >
            Info
          </Button>
        </div>
      </section>

      {/* Modal demo */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Modal</h3>
        </div>
        <div className="card-body">
          <Button
            variant="primary"
            onClick={() => setModalOpen(true)}
            startIcon={<Plus size={18} />}
          >
            Open demo modal
          </Button>
          <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Ticket">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Subject
                </label>
                <Input placeholder="Enter ticket subject" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <Input placeholder="Describe your issue" />
              </div>
              <div className="flex justify-end gap-3">
                <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" type="submit" loading={loading}>
                  Create ticket
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      </section>

      {/* Skeleton demo */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Skeleton Loading</h3>
        </div>
        <div className="card-body space-y-3">
          <Skeleton width="40%" height="1.5rem" />
          <Skeleton width="70%" height="1rem" />
          <Skeleton width="100%" height="3rem" className="rounded-full" />
          <div className="flex gap-3">
            <Skeleton width="48%" height="100px" className="rounded-2xl" />
            <Skeleton width="48%" height="100px" className="rounded-2xl" />
          </div>
        </div>
      </section>

      {/* EmptyState demo */}
      <section className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold text-brand-text">Empty State</h3>
        </div>
        <div className="card-body p-12">
          <EmptyState
            icon={<Ticket className="h-12 w-12 text-slate-300" />}
            title="No tickets found"
            description="You don't have any tickets yet. Create one to get started."
            action={
              <Button variant="primary">
                <Plus size={18} className="mr-2" />
                Create ticket
              </Button>
            }
          />
        </div>
      </section>
    </div>
  );
}
