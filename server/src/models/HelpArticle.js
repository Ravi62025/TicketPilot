const mongoose = require("mongoose");

const helpArticleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 200 },
    content: { type: String, required: true },
    summary: { type: String, trim: true, maxlength: 500 },
    category: { type: String, trim: true, maxlength: 100, default: "General" },
    tags: [{ type: String, trim: true, maxlength: 50 }],
    isPublished: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    chunkCount: { type: Number, default: 0 },
    lastIndexedAt: { type: Date },
  },
  { timestamps: true }
);

helpArticleSchema.index({ slug: 1 }, { unique: true });
helpArticleSchema.index({ isPublished: 1, category: 1 });
helpArticleSchema.index({ createdAt: -1 });

module.exports = mongoose.model("HelpArticle", helpArticleSchema);
