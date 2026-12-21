const HelpArticle = require("../models/HelpArticle");
const ArticleChunk = require("../models/ArticleChunk");
const { validationResult } = require("express-validator");
const {
  generateEmbedding,
  reindexArticle,
  deleteChunks,
} = require("../services/embeddingService");

const ALLOWED_CATEGORIES = [
  "General",
  "Billing",
  "Technical",
  "Feature",
  "Bug",
  "Getting Started",
  "Account",
  "Security",
];

/**
 * GET /api/help-articles
 * Public: list published articles (with optional category/tag/search filters).
 * Customers and staff can read published articles.
 */
exports.listArticles = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { category, tag, search, page = 1, limit = 20 } = req.query;

    const filter = { isPublished: true };
    if (category) filter.category = category;
    if (tag) filter.tags = tag;
    if (search) {
      const safe = String(search).slice(0, 100);
      const escaped = escapeRegex(safe);
      filter.$or = [
        { title: { $regex: escaped, $options: "i" } },
        { content: { $regex: escaped, $options: "i" } },
        { summary: { $regex: escaped, $options: "i" } },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10), 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [articles, total] = await Promise.all([
      HelpArticle.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      HelpArticle.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: articles,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (_error) {
    console.error("List articles failed: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * Escape user input before using it in a MongoDB $regex to prevent
 * NoSQL injection via regex metacharacters.
 */
const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * GET /api/help-articles/admin
 * Admin-only: list all articles (published and unpublished).
 */
exports.listArticlesAdmin = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { category, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (category) filter.category = category;

    const pageNum = Math.max(parseInt(page, 10), 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [articles, total] = await Promise.all([
      HelpArticle.find(filter)
        .populate("createdBy", "name email")
        .populate("updatedBy", "name email")
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limitNum),
      HelpArticle.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: articles,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (_error) {
    console.error("List admin articles failed: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * GET /api/help-articles/:id
 * Public: get a single published article.
 */
exports.getArticle = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const article = await HelpArticle.findById(req.params.id);
    if (!article || !article.isPublished) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }
    return res.json({ success: true, data: article });
  } catch (_error) {
    if (_error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Article not found" });
    }
    console.error("Get article failed: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * POST /api/help-articles
 * Admin-only: create an article and index its chunks.
 */
exports.createArticle = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const { title, content, summary, category, tags, isPublished } = req.body;

    // Generate a slug from the title.
    const baseSlug = String(title)
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    let slug = baseSlug || "article";
    let counter = 1;
    while (await HelpArticle.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const article = await HelpArticle.create({
      title,
      slug,
      content: content || "",
      summary: summary || "",
      category: category || "General",
      tags: Array.isArray(tags) ? tags : [],
      isPublished: isPublished !== undefined ? isPublished : true,
      createdBy: req.user.id,
      updatedBy: req.user.id,
    });

    // Index chunks after article creation (awaited so failures surface).
    let indexing = { status: "unavailable", count: 0, failed: 0 };
    try {
      const indexResult = await reindexArticle(article);
      indexing = {
        status: indexResult.status,
        count: indexResult.count,
        failed: indexResult.failed,
      };
    } catch (_indexError) {
      // Indexing failure must not fail article creation. Article data is safe;
      // chunks can be re-indexed later via the update endpoint.
      indexing = { status: "failed", count: 0, failed: 0 };
    }

    const populated = await HelpArticle.findById(article._id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return res.status(201).json({
      success: true,
      message: "Article created",
      data: populated,
      indexing,
    });
  } catch (_error) {
    console.error("Error creating article: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * PATCH /api/help-articles/:id
 * Admin-only: update an article; re-index chunks when content changes.
 */
exports.updateArticle = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const article = await HelpArticle.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    const { title, content, summary, category, tags, isPublished } = req.body;

    if (title !== undefined) article.title = title;
    if (content !== undefined) article.content = content;
    if (summary !== undefined) article.summary = summary;
    if (category !== undefined) article.category = category;
    if (tags !== undefined) article.tags = Array.isArray(tags) ? tags : [];
    if (isPublished !== undefined) article.isPublished = isPublished;
    article.updatedBy = req.user.id;

    // Re-generate slug if the title changed.
    if (title !== undefined && title !== article.title) {
      const baseSlug = String(title)
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      let slug = baseSlug || "article";
      let counter = 1;
      while (await HelpArticle.findOne({ slug, _id: { $ne: article._id } })) {
        slug = `${baseSlug}-${counter}`;
        counter += 1;
      }
      article.slug = slug;
    }

    await article.save();

    // Re-index chunks when content changed (keeps embeddings in sync).
    let indexing = { status: "skipped", count: 0, failed: 0 };
    if (content !== undefined) {
      try {
        const indexResult = await reindexArticle(article);
        indexing = {
          status: indexResult.status,
          count: indexResult.count,
          failed: indexResult.failed,
        };
      } catch (_indexError) {
        // Indexing failure must not fail the metadata update. Article data is safe.
        indexing = { status: "failed", count: 0, failed: 0 };
      }
    }

    const populated = await HelpArticle.findById(article._id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    return res.json({
      success: true,
      message: "Article updated",
      data: populated,
      indexing,
    });
  } catch (_error) {
    if (_error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Article not found" });
    }
    console.error("Error updating article: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * DELETE /api/help-articles/:id
 * Admin-only: delete an article and all its chunks.
 */
exports.deleteArticle = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    const article = await HelpArticle.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    // Remove all vector chunks for this article first.
    let chunksDeleted = false;
    try {
      await deleteChunks(article._id);
      chunksDeleted = true;
    } catch (_chunkError) {
      // Do not delete the article if chunk removal failed — that would
      // leave orphaned chunks without a parent article.
      return res.status(500).json({ success: false, message: "Server error" });
    }

    if (!chunksDeleted) {
      return res.status(500).json({ success: false, message: "Server error" });
    }

    await HelpArticle.findByIdAndDelete(req.params.id);

    return res.json({ success: true, message: "Article deleted" });
  } catch (_error) {
    if (_error.kind === "ObjectId") {
      return res.status(404).json({ success: false, message: "Article not found" });
    }
    console.error("Error deleting article: internal server error");
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

/**
 * POST /api/help-articles/search
 * Semantic (vector) search over article chunks via Atlas Vector Search.
 * Falls back to plain text search if vector search is unavailable.
 * Body: { query, limit? }
 */
exports.semanticSearch = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  try {
    // The route sends the query as a query parameter (?q=...), not in the body.
    const { query: bodyQuery, limit: bodyLimit } = req.body || {};
    const { q: queryParam, limit: queryLimit } = req.query;
    const query = bodyQuery || queryParam || "";
    const limitRaw = bodyLimit !== undefined ? bodyLimit : queryLimit;
    if (!String(query).trim()) {
      return res.status(400).json({ success: false, message: "Query is required" });
    }
    const safeQuery = String(query).slice(0, 200);
    const limitNum = Math.min(Math.max(parseInt(limitRaw, 10), 1), 20);
    const escapedQuery = escapeRegex(safeQuery);

    const embedding = await generateEmbedding(safeQuery);
    const results = [];
    let vectorSearchUsed = false;

    if (embedding) {
      // Atlas Vector Search $vectorSearch over article_chunks.embedding.
      const chunks = await ArticleChunk.aggregate([
        {
          $vectorSearch: {
            index: "vector_index",
            queryVector: embedding,
            path: "embedding",
            numCandidates: limitNum * 50,
            limit: limitNum,
          },
        },
        {
          $lookup: {
            from: "helparticles",
            localField: "article",
            foreignField: "_id",
            as: "articleDoc",
          },
        },
        { $unwind: "$articleDoc" },
        { $match: { "articleDoc.isPublished": true } },
        {
          $project: {
            _id: 1,
            content: 1,
            score: { $meta: "vectorSearchScore" },
            article: {
              _id: "$articleDoc._id",
              title: "$articleDoc.title",
              slug: "$articleDoc.slug",
              summary: "$articleDoc.summary",
              category: "$articleDoc.category",
              tags: "$articleDoc.tags",
            },
          },
        },
      ]);

      vectorSearchUsed = true;

      // Dedupe by article, keep best score, and collect article IDs.
      const bestByArticle = new Map();
      chunks.forEach((c) => {
        const existing = bestByArticle.get(c.article._id.toString());
        if (!existing || c.score > existing.score) {
          bestByArticle.set(c.article._id.toString(), c);
        }
      });

      results.push(
        ...Array.from(bestByArticle.values()).map((c) => ({
          ...c.article,
          score: c.score,
          snippet: c.content,
        }))
      );
    }

    // Also run a lightweight text search for keyword matches not captured by vectors.
    const textResults = await HelpArticle.find({
      isPublished: true,
      $or: [
        { title: { $regex: escapedQuery, $options: "i" } },
        { content: { $regex: escapedQuery, $options: "i" } },
        { summary: { $regex: escapedQuery, $options: "i" } },
      ],
    }).limit(limitNum);

    // Merge: vector results first, then text results not already included.
    const seen = new Set(results.map((r) => r._id.toString()));
    textResults.forEach((r) => {
      if (!seen.has(r._id.toString())) {
        results.push({ ...r.toObject(), score: 0, snippet: (r.summary || "").slice(0, 200) });
        seen.add(r._id.toString());
      }
    });

    results.splice(limitNum);

    // fallback=true only when no vector search was performed (e.g. embedding failed).
    return res.json({
      success: true,
      data: results,
      query: safeQuery,
      fallback: !vectorSearchUsed,
    });
  } catch (_error) {
    // Log safely — never log the query text, article content, or API key.
    console.error("Search failed: internal error");
    // Graceful fallback: pure text search if vector search isn't configured.
    try {
      const { query: bodyQuery2 } = req.body || {};
      const { q: queryParam2 } = req.query;
      const safeQuery = String(bodyQuery2 || queryParam2 || "").slice(0, 200);
      const limitRaw = (req.body && req.body.limit) !== undefined ? req.body.limit : req.query.limit;
      const limitNum = Math.min(Math.max(parseInt(limitRaw, 10), 1), 20);
      const escapedQuery = escapeRegex(safeQuery);
      const articles = await HelpArticle.find({
        isPublished: true,
        $or: [
          { title: { $regex: escapedQuery, $options: "i" } },
          { content: { $regex: escapedQuery, $options: "i" } },
          { summary: { $regex: escapedQuery, $options: "i" } },
        ],
      }).limit(limitNum);
      return res.json({
        success: true,
        data: articles.map((a) => ({ ...a.toObject(), score: 0, snippet: (a.summary || "").slice(0, 200) })),
        query: safeQuery,
        fallback: true,
      });
    } catch (_fallbackError) {
      console.error("Search fallback failed: internal error");
      return res.status(500).json({ success: false, message: "Search failed" });
    }
  }
};

exports.ALLOWED_CATEGORIES = ALLOWED_CATEGORIES;
