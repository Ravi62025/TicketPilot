import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../components/Button";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex h-screen flex-col items-center justify-center text-center p-6 bg-brand-bg">
      <span className="font-serif text-6xl font-bold text-ink tracking-tighter">404</span>
      <h2 className="font-serif text-2xl font-bold text-ink mb-2">Page not found</h2>
      <p className="text-muted-ink mb-8">
        The page you're looking for doesn't exist.
      </p>
      <Button variant="primary" onClick={() => navigate("/")}>
        <ArrowRight className="h-4 w-4 mr-2" /> Back to dashboard
      </Button>
    </div>
  );
}
