import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../components/Button";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex h-screen flex-col items-center justify-center text-center p-6">
      <div className="text-6xl font-bold text-indigo-600 mb-4">404</div>
      <h2 className="text-2xl font-bold text-brand-text mb-2">Page not found</h2>
      <p className="text-slate-500 mb-8">
        The page you're looking for doesn't exist.
      </p>
      <Button variant="primary" onClick={() => navigate("/")}>
        <ArrowRight className="h-4 w-4 mr-2" /> Back to dashboard
      </Button>
    </div>
  );
}
