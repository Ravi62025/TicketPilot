import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, Edit2, Search, Plus } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import { useToast } from "../context/ToastContext";
import { articleAPI } from "../api/articles";

const PUBLISHED_BADGE = { true: "success", false: "default" };

export default function ArticlesList() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [articles, setArticles] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArticles();
  }, []);

  const loadArticles = async () => {
    setLoading(true);
    try {
      const res = await articleAPI.adminList({ limit: 100 });
      setArticles(res.data.data || []);
    } catch (error) {
      toast({ type: "error", message: "Failed to load articles" });
      setArticles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this article? This cannot be undone.")) return;
    try {
      await articleAPI.remove(id);
      toast({ type: "success", message: "Article deleted" });
      setArticles((prev) => prev.filter((a) => a._id !== id));
    } catch (error) {
      toast({ type: "error", message: "Delete failed" });
    }
  };

  const openArticleEdit = (id) => {
    navigate("/admin/articles/" + id + "/edit");
  };

  const filtered = articles.filter((a) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      a.title.toLowerCase().includes(q) ||
      (a.content || "").toLowerCase().includes(q) ||
      (a.summary || "").toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="w-12 h-12 rounded-full skeleton" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-brand-text">Help Articles</h2>
          <p className="text-slate-500 text-sm">
            Manage published and draft help articles.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => navigate("/admin/articles/new")}
          startIcon={<Plus size={18} />}
        >
          Create article
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search title or content…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <EmptyState
              icon={<Trash2 className="h-12 w-12 text-slate-300" />}
              title={query ? "No matching articles" : "No articles yet"}
              description={
                query
                  ? "Try a different search term."
                  : "Create your first help article to get started."
              }
              action={query ? null : (<Button variant="primary" onClick={() => navigate("/admin/articles/new")}><Plus className="h-4 w-4 mr-2" /> Create article</Button>)}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Title</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Updated</th>
                  <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((article) => (
                  <tr key={article._id} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <LinkToArticle article={article} />
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={PUBLISHED_BADGE[article.isPublished] ?? "default"}>
                        {article.category || "General"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={PUBLISHED_BADGE[article.isPublished] ?? "default"}>
                        {article.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 text-right">
                      {new Date(article.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openArticleEdit(article._id)}
                      >
                        <Edit2 className="h-4 w-4 mr-1" /> Edit
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(article._id)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// Small link component to keep table cells clean
function LinkToArticle({ article }) {
  const navigate = useNavigate();
  const url = "/admin/articles/" + article._id + "/edit";
  return (
    <button
      type="button"
      onClick={() => navigate(url)}
      className="text-left font-medium text-brand-text hover:underline flex items-center gap-1"
    >
      {article.title}
      <span className="text-xs opacity-50">&#8594;</span>
    </button>
  );
}
