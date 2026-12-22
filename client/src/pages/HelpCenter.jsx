import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, BookOpen, Clock, ArrowRight, Sparkles } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import Input from "../components/Input";
import EmptyState from "../components/EmptyState";
import { useToast } from "../context/ToastContext";
import { articleAPI } from "../api/articles";

const CATEGORY_BADGE = {
  General: "default",
  Billing: "primary",
  Technical: "warning",
  Feature: "success",
  Bug: "danger",
  "Getting Started": "primary",
  Account: "default",
  Security: "warning",
};

export default function HelpCenter() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [results, setResults] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await articleAPI.list({ limit: 100 });
      const cats = Array.from(
        new Set((res.data.data || []).map((a) => a.category).filter(Boolean))
      ).sort();
      setCategories(cats);
    } catch {
      setCategories([]);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setFallback(false);
    try {
      const res = await articleAPI.search(query, 10);
      setResults(res.data.data || []);
      setFallback(!!res.data.fallback);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        toast({ type: "error", message: "Please sign in again to search articles." });
      } else if (status === 429) {
        toast({ type: "error", message: "Too many searches. Try again later." });
      } else {
        toast({ type: "error", message: "Search failed" });
      }
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setFallback(false);
  };

  const openArticle = (id) => {
    navigate("/help-center/" + id);
  };

  const filtered = useMemo(() => {
    if (!results.length) return results;
    if (!categoryFilter) return results;
    return results.filter((r) => r.category === categoryFilter);
  }, [results, categoryFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-brand-text">Help Center</h2>
        <p className="mt-1 text-slate-500">
          Search our help articles. Results are ranked by semantic relevance.
        </p>
      </div>

      {/* Search bar */}
      <Card className="p-6">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3 items-end">
          <div className="flex-1 min-w-0">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Search articles
            </label>
            <Input
              placeholder="e.g. reset password, billing, integration"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="md:w-64">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input w-full"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Button variant="primary" type="submit" loading={loading} disabled={loading}>
            <Search className="h-4 w-4 mr-2" /> Search
          </Button>
          {query && (
            <Button variant="outline" type="button" onClick={handleClear}>
              Clear
            </Button>
          )}
          {fallback && (
            <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-100">
              Vector search unavailable — keyword results shown
            </span>
          )}
        </form>
      </Card>

      {/* Results */}
      <div>
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-sm">
            <Sparkles className="h-8 w-8 animate-spin mb-2" />
            Searching articles…
          </div>
        )}
        {!loading && results.length === 0 && query && (
          <div className="py-20 text-center">
            <EmptyState
              icon={<BookOpen className="h-12 w-12 text-slate-300" />}
              title="No articles found"
              description="Try different keywords or browse all categories."
              action={
                <Button variant="outline" onClick={handleClear}>
                  Clear search
                </Button>
              }
            />
          </div>
        )}
        {!loading && results.length === 0 && !query && (
          <div className="py-20 text-center">
            <EmptyState
              icon={<BookOpen className="h-12 w-12 text-slate-300" />}
              title="No articles yet"
              description="There are no published help articles. Check back soon."
            />
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((article) => (
              <Card key={article._id} className="p-6 hover:border-indigo-200 transition-colors cursor-pointer" onClick={() => openArticle(article._id)}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <Sparkles className="h-4 w-4 text-indigo-500 mb-1" />
                    {article.score !== undefined && article.score > 0 && (
                      <span className="text-xs text-slate-400 ml-1">relevant</span>
                    )}
                  </div>
                  <Badge variant={CATEGORY_BADGE[article.category] || "default"}>
                    {article.category}
                  </Badge>
                </div>
                <h3 className="text-lg font-bold text-brand-text mb-2 line-clamp-2">
                  {article.title}
                </h3>
                <p className="text-sm text-slate-600 mb-4 line-clamp-3">
                  {article.summary || article.content?.slice(0, 200) || ""}
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  {(article.tags || []).slice(0, 3).map((tag) => (
                    <Badge key={tag} variant="default" className="text-[10px]">
                      {tag}
                    </Badge>
                  ))}
                </div>
                <div className="mt-4 flex items-center text-xs text-slate-500">
                  <Clock className="h-3 w-3 mr-1" />
                  <span>Updated {new Date(article.updatedAt).toLocaleDateString()}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Browse all link when no results */}
      {!loading && query && filtered.length === 0 && (
        <div className="text-center">
          <Button variant="outline" onClick={handleClear}>
            <ArrowRight className="h-4 w-4 mr-2" /> Browse all articles
          </Button>
        </div>
      )}
    </div>
  );
}
