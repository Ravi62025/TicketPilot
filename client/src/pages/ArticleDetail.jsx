import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { BookOpen, Clock, Tag, ArrowLeft, Sparkles } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Badge from "../components/Badge";
import EmptyState from "../components/EmptyState";
import { useToast } from "../context/ToastContext";
import { articleAPI } from "../api/articles";

export default function ArticleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadArticle();
  }, [id]);

  const loadArticle = async () => {
    try {
      const res = await articleAPI.get(id);
      setArticle(res.data.data);
    } catch (error) {
      toast({ type: "error", message: "Article not found" });
      navigate("/help-center");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="w-12 h-12 rounded-full skeleton" />
      </div>
    );
  }

  if (!article) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => navigate("/help-center")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to help center
        </Button>
      </div>

      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <Sparkles className="h-4 w-4 text-indigo-500 mb-2" />
            <h2 className="text-2xl font-bold text-brand-text mb-2">
              {article.title}
            </h2>
            <p className="text-sm text-slate-500 mb-3">
              {article.summary || ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge variant={article.category ? "primary" : "default"}>
                {article.category || "General"}
              </Badge>
              {(article.tags || []).slice(0, 5).map((tag) => (
                <Badge key={tag} variant="default" className="text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock className="h-3 w-3 mr-1" />
            <span>
              Updated {new Date(article.updatedAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="prose prose-slate max-w-none text-brand-text leading-relaxed">
          {article.content.split("\n\n").map((para, i) => (
            <p key={i} className="mb-4 whitespace-pre-wrap break-words">
              {para}
            </p>
          ))}
        </div>
      </Card>
    </div>
  );
}
