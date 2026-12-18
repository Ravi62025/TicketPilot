const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

// NOTE: text-embedding-004 was shut down by Google on 2026-01-14.
// Replacement: gemini-embedding-001 (Google's current embedding model).
// Supported output dimensions: 768, 1024, 1536, 3072. Default: 768.
// If you change the dimension here, you must recreate the Atlas Vector Search
// index with the matching numDimensions and re-index all articles.
const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";
const DEFAULT_EMBEDDING_DIMENSIONS = 768;

// Target ~512 tokens per chunk (~1000-1200 chars); overlap preserves context.
const MAX_CHUNK_CHARS = 1200;
const CHUNK_OVERLAP_CHARS = 150;
const MAX_CONTENT_CHARS = 50000;

/**
 * Embedding service for help-article RAG.
 *
 * Splits article content into overlapping chunks, generates embeddings via
 * Gemini's embedContent REST API, and persists chunks to MongoDB so Atlas
 * Vector Search can run k-NN (cosine) similarity over them.
 *
 * Security notes:
 * - Article text is treated as untrusted data; it is only embedded, never
 *   executed or reflected back as instructions.
 * - Text is length-capped before sending to the model.
 * - Nothing sensitive (article content, embedding vectors, API key) is logged.
 */
exports.DEFAULT_EMBEDDING_MODEL = DEFAULT_EMBEDDING_MODEL;
exports.DEFAULT_EMBEDDING_DIMENSIONS = DEFAULT_EMBEDDING_DIMENSIONS;

/**
 * Split text into overlapping chunks of roughly MAX_CHUNK_CHARS characters,
 * preferring to split at sentence / paragraph boundaries.
 */
exports.chunkText = (text, maxChars = MAX_CHUNK_CHARS, overlap = CHUNK_OVERLAP_CHARS) => {
  if (!text) return [];
  const chunks = [];
  let start = 0;
  const len = text.length;
  while (start < len) {
    let end = Math.min(start + maxChars, len);
    // If not at the end, try to break at the last sentence/paragraph boundary
    // within the window so chunks don't split mid-sentence.
    if (end < len) {
      const boundary = Math.max(
        text.lastIndexOf("\n\n", end),
        text.lastIndexOf(". ", end),
        text.lastIndexOf("? ", end),
        text.lastIndexOf("! ", end)
      );
      if (boundary > start && boundary <= end) {
        end = boundary + 1;
      }
    }
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= len) break;
    start = end - overlap;
    if (start < 0) start = 0;
    if (start >= end) start = end; // avoid infinite loop on very long single words
  }
  return chunks;
};

/**
 * Generate a single embedding vector for a piece of text via Gemini embedContent.
 * Returns an array of exactly DEFAULT_EMBEDDING_DIMENSIONS finite numbers (or null on failure).
 * Nothing sensitive is logged.
 */
exports.generateEmbedding = async (text) => {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
  if (!apiKey || !model) {
    return null;
  }

  const safeText = String(text).slice(0, MAX_CONTENT_CHARS);

  try {
    const res = await fetch(
      `${GEMINI_API_BASE}/models/${model}:embedContent`,
      {
        method: "POST",
        signal: AbortSignal.timeout(30000),
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          model: `models/${model}`,
          content: { parts: [{ text: safeText }] },
          outputDimensionality: DEFAULT_EMBEDDING_DIMENSIONS,
        }),
      }
    );

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const values = data.embedding?.values;
    if (!Array.isArray(values) || values.length === 0) {
      return null;
    }
    // Validate exact dimension count matches what the index expects.
    if (values.length !== DEFAULT_EMBEDDING_DIMENSIONS) {
      return null;
    }
    const cleaned = values.map(Number);
    // Reject NaN, Infinity, or non-numeric values.
    if (cleaned.some((v) => !Number.isFinite(v))) {
      return null;
    }
    return cleaned;
  } catch {
    return null;
  }
};

/**
 * Replace all chunks for an article: re-chunk the content, embed each chunk,
 * then swap old chunks for the new ones using a MongoDB transaction when the
 * deployment supports one.
 *
 * Replacement strategy:
 *   1. Validate the article and embedding configuration before touching anything.
 *   2. Generate all new chunk embeddings in memory first. Old chunks are never
 *      touched during embedding generation.
 *   3. If ANY chunk fails to embed, preserve the existing chunks and return
 *      "failed" — never replace a complete chunk set with an incomplete subset.
 *   4. Attempt a MongoDB transactional swap (delete old chunks + insert new
 *      chunks atomically). `mongoose.startSession()` success is NOT treated as
 *      proof of transaction support; the actual transaction operations are
 *      attempted, and any failure aborts and rolls back, preserving old chunks.
 *   5. If sessions/transactions are unsupported on this deployment
 *      (e.g. Atlas free tier M0/M2/M5, standalone mongod), do NOT delete
 *      existing chunks. Preserve them and return "failed".
 *
 * Article data itself is never deleted — if indexing fails, the article
 * remains intact with its existing chunks (stale but present).
 *
 * Returns { status, count, failed } where status is one of:
 *   "complete"  - all chunks embedded and stored atomically
 *   "failed"    - no chunks stored (embedding failure, unsupported transaction,
 *                 or database error); existing chunks are preserved
 *   "unavailable" - embedding service not configured (no API key); existing
 *                   chunks are preserved untouched
 */
exports.reindexArticle = async (article) => {
  const ArticleChunk = require("../models/ArticleChunk");
  const mongoose = require("mongoose");

  // Reject a null/undefined article before accessing any property.
  if (!article || !article._id) {
    return { status: "failed", count: 0, failed: 0 };
  }

  // Empty or whitespace-only content: clear chunks, no embeddings needed.
  if (!article.content || !String(article.content).trim()) {
    try {
      await ArticleChunk.deleteMany({ article: article._id });
      await ArticleChunk.updateOne(
        { article: article._id },
        { $set: { chunkCount: 0, lastIndexedAt: new Date() } },
        { upsert: false }
      );
    } catch (_dbError) {
      // Do not swallow database errors that affect indexing consistency.
      return { status: "failed", count: 0, failed: 0 };
    }
    return { status: "complete", count: 0, failed: 0 };
  }

  // If the embedding service is not configured, preserve old chunks untouched.
  if (!process.env.GEMINI_API_KEY) {
    return { status: "unavailable", count: 0, failed: 0 };
  }

  // Phase 1: Generate all embeddings in memory. Old chunks are untouched.
  const chunks = exports.chunkText(article.content);
  if (chunks.length === 0) {
    // Content produced no chunks (should not happen for non-empty trimmed text,
    // but handle defensively). Treat as empty content.
    try {
      await ArticleChunk.deleteMany({ article: article._id });
      await ArticleChunk.updateOne(
        { article: article._id },
        { $set: { chunkCount: 0, lastIndexedAt: new Date() } },
        { upsert: false }
      );
    } catch (_dbError) {
      return { status: "failed", count: 0, failed: 0 };
    }
    return { status: "complete", count: 0, failed: 0 };
  }

  const docs = [];
  let failed = 0;
  for (let i = 0; i < chunks.length; i++) {
    const embedding = await exports.generateEmbedding(chunks[i]);
    if (!embedding) {
      failed += 1;
      continue; // never insert a null or invalid vector
    }
    docs.push({
      article: article._id,
      chunkIndex: i,
      content: chunks[i],
      embedding,
      tokenCount: chunks[i].length,
    });
  }

  // If ANY chunk failed to embed, preserve the existing chunks and report
  // failure. Do not replace a complete chunk set with an incomplete subset.
  if (failed > 0) {
    return { status: "failed", count: 0, failed: chunks.length };
  }

  // All chunks embedded successfully. Attempt a transactional swap.
  let session;
  try {
    session = await mongoose.startSession();
  } catch (_sessionError) {
    // Cannot create a session — transactions unsupported on this deployment.
    // Preserve existing chunks and report failure.
    return { status: "failed", count: 0, failed: chunks.length };
  }

  try {
    await session.withTransaction(async () => {
      await ArticleChunk.deleteMany({ article: article._id }).session(session);
      await ArticleChunk.insertMany(docs, { ordered: true, session });
    });
  } catch (_txError) {
    // withTransaction exhausted its retry policy. The final commit outcome
    // may be uncertain — old chunks may or may not have been replaced. Do not
    // claim they were preserved.
    return { status: "failed", count: 0, failed: chunks.length };
  } finally {
    try {
      await session.endSession();
    } catch (_endError) {
      // Session end failure does not affect chunk data or commit outcome.
    }
  }

  // Record indexing metadata on the article (outside the transaction).
  // This is a best-effort cache update; chunk data itself is already consistent.
  const HelpArticle = require("../models/HelpArticle");
  await HelpArticle.findByIdAndUpdate(article._id, {
    chunkCount: docs.length,
    lastIndexedAt: new Date(),
  }).catch(() => {});

  return { status: "complete", count: docs.length, failed: 0 };
};

/**
 * Delete all chunks belonging to an article (called on article deletion).
 * Throws if deletion fails so the caller can avoid orphaned chunks.
 */
exports.deleteChunks = async (articleId) => {
  const ArticleChunk = require("../models/ArticleChunk");
  await ArticleChunk.deleteMany({ article: articleId });
};
