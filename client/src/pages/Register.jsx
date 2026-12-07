import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { Mail, Lock, User, ShieldCheck, ArrowRight } from "lucide-react";
import Button from "../components/Button";
import Input from "../components/Input";
import Card from "../components/Card";

export default function Register() {
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate("/preview");
  };

  return (
    <div className="flex h-screen items-center justify-center bg-brand-bg">
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-8">
          <ShieldCheck className="mx-auto h-10 w-10 text-indigo-600 mb-3" />
          <h1 className="text-2xl font-bold text-brand-text">Create account</h1>
          <p className="mt-1 text-slate-500">Join TicketPilot as a customer</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input placeholder="Alex Rivera" className="pl-10" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input placeholder="name@company.com" className="pl-10" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <Input placeholder="••••••••" type="password" className="pl-10" />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Public registration creates a customer account.
            </p>
          </div>
          <Button variant="primary" type="submit" className="w-full">
            Create account <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-medium">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
