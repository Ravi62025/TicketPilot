import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Button from "../components/Button";

export default class ErrorBoundary extends Component {
  state = { hasError: null };

  static getDerivedStateFromError(error) {
    return { hasError: error };
  }

  resetError = () => {
    this.setState({ hasError: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const fallback = this.props.fallback;
      if (fallback) {
        return typeof fallback === "function"
          ? fallback(this.state.hasError)
          : fallback;
      }
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center text-center p-6 bg-brand-bg">
          <AlertTriangle className="h-12 w-12 text-brand-brass mb-6" />
          <h2 className="font-serif text-xl font-bold text-ink mb-2">
            Something went wrong
          </h2>
          <p className="text-muted-ink mb-6">
            An unexpected error occurred on this page.
          </p>
          <Button variant="outline" onClick={this.resetError} startIcon={<RefreshCw size={18} />}>
            Reload
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
