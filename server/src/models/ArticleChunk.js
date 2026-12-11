const mongoose = require("mongoose");

const articleChunkSchema = new mongoose.Schema(
  {
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "HelpArticle",
      required: true,
      index: true,
    },
    chunkIndex: { type: Number, required: true },
    content: { type: String, required: true },
    embedding: { type: [Number], required: true },
    tokenCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

articleChunkSchema.index({ article: 1, chunkIndex: 1 }, { unique: true });
articleChunkSchema.index({ article: 1 });

module.exports = mongoose.model("ArticleChunk", articleChunkSchema);
