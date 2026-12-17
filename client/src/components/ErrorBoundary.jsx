import { Component } from "react";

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
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <h2 className="text-xl font-bold text-brand-text mb-2">
            Something went wrong
          </h2>
          <p className="text-slate-500 mb-6">
            An unexpected error occurred on this page.
          </p>
          <button
            onClick={this.resetError}
            className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
