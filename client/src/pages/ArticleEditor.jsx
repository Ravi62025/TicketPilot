import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Edit2, Trash2, ArrowLeft, Plus } from "lucide-react";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import Select from "../components/Select";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { articleAPI } from "../api/articles";

const CATEGORIES = [
  "General",
  "Billing",
  "Technical",
  "Feature",
  "Bug",
  "Getting Started",
  "Account",
  "Security",
];

export default function ArticleEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const isEdit = !!id;
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    summary: "",
    category: "General",
    tags: [],
    isPublished: true,
  });
  const [tagsInput, setTagsInput] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isEdit) {
      loadArticle(id);
    } else {
      setLoading(false);
    }
  }, [isEdit, id]);

  const loadArticle = async (id) => {
    try {
      const res = await articleAPI.adminList({ limit: 1 });
      // adminList returns all articles; find the one we need, or fall back to public get
      const article = (res.data.data || []).find((a) => a._id === id);
      if (article) {
        setFormData({
          title: article.title,
          content: article.content || "",
          summary: article.summary || "",
          category: article.category || "General",
          tags: article.tags || [],
          isPublished: article.isPublished !== undefined ? article.isPublished : true,
        });
      } else {
        const res2 = await articleAPI.get(id);
        const a = res2.data.data;
        setFormData({
          title: a.title,
          content: a.content || "",
          summary: a.summary || "",
          category: a.category || "General",
          tags: a.tags || [],
          isPublished: a.isPublished !== undefined ? a.isPublished : true,
        });
      }
    } catch (error) {
      toast({ type: "error", message: "Failed to load article" });
      navigate("/admin/articles");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (key, value) => {
    setFormData({ ...formData, [key]: value });
    if (errors[key]) setErrors({ ...errors, [key]: "" });
  };

  const handleTagsChange = (e) => {
    setTagsInput(e.target.value);
  };

  const addTag = () => {
    const tag = tagsInput.trim();
    if (!tag || formData.tags.includes(tag)) return;
    setFormData({ ...formData, tags: [...formData.tags, tag] });
    setTagsInput("");
  };

  const removeTag = (tag) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((t) => t !== tag),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!formData.title) newErrors.title = "Title is required";
    else if (formData.title.length > 200) newErrors.title = "Title must be under 200 characters";
    if (!formData.content) newErrors.content = "Content is required";
    if (!CATEGORIES.includes(formData.category)) newErrors.category = "Invalid category";
    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    setSubmitting(true);
    try {
      const payload = {
        title: formData.title,
        content: formData.content,
        summary: formData.summary,
        category: formData.category,
        tags: formData.tags,
        isPublished: formData.isPublished,
      };
      if (isEdit) {
        await articleAPI.update(id, payload);
        toast({ type: "success", message: "Article updated" });
      } else {
        await articleAPI.create(payload);
        toast({ type: "success", message: "Article created" });
      }
      navigate("/admin/articles");
    } catch (error) {
      const data = error.response?.data;
      if (data?.errors) {
        const fieldErrors = {};
        data.errors.forEach((err) => {
          fieldErrors[err.path] = err.msg;
        });
        setErrors(fieldErrors);
      } else {
        toast({ type: "error", message: data?.message || "Save failed" });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this article? This cannot be undone.")) return;
    try {
      await articleAPI.remove(id);
      toast({ type: "success", message: "Article deleted" });
      navigate("/admin/articles");
    } catch (error) {
      toast({ type: "error", message: "Delete failed" });
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="w-12 h-12 rounded-full skeleton" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-brand-text">
            {isEdit ? "Edit Article" : "Create Article"}
          </h2>
          <p className="text-slate-500 text-sm">
            {isEdit ? "Update the help article content." : "Write a new help article."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/admin/articles")}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to articles
          </Button>
          {isEdit && (
            <Button variant="danger" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" /> Delete
            </Button>
          )}
        </div>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Title
            </label>
            <Input
              name="title"
              placeholder="e.g. How to reset your password"
              value={formData.title}
              onChange={(e) => handleChange("title", e.target.value)}
              className={errors.title ? "border-danger focus:ring-danger focus:border-danger" : ""}
            />
            {errors.title && <p className="mt-1 text-xs text-danger">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Category
            </label>
            <Select
              value={formData.category}
              onChange={(e) => handleChange("category", e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Summary
            </label>
            <Input
              name="summary"
              placeholder="Short summary shown in search results"
              value={formData.summary}
              onChange={(e) => handleChange("summary", e.target.value)}
            />
            <p className="mt-1 text-xs text-slate-500">
              Max 500 characters. Shown beneath the title in search cards.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Content
            </label>
            <textarea
              name="content"
              rows={14}
              className="block w-full rounded-xl border border-slate-200 bg-white text-brand-text placeholder-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-colors px-4 py-3"
              value={formData.content}
              onChange={(e) => handleChange("content", e.target.value)}
            />
            {errors.content && <p className="mt-1 text-xs text-danger">{errors.content}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tags
              </label>
              <div className="flex gap-1 mb-2">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="ml-1 text-slate-400 hover:text-danger"
                      aria-label={`Remove tag ${tag}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Add a tag…"
                  value={tagsInput}
                  onChange={handleTagsChange}
                  onKeyDown={(e) => e.key === "Enter" && addTag()}
                  className="flex-1 input"
                />
                <Button type="button" variant="outline" size="sm" onClick={addTag}>
                  Add
                </Button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Press Enter to add each tag (max 20).
              </p>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isPublished}
                  onChange={(e) => handleChange("isPublished", e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm text-slate-600">Published</span>
              </label>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button
              variant="outline"
              type="button"
              onClick={() => navigate("/admin/articles")}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              loading={submitting}
              disabled={submitting}
            >
              {isEdit ? "Update article" : <><Plus className="h-4 w-4 mr-2" /> Create article</>}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
