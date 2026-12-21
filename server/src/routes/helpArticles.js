const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, allowRoles } = require("../middleware/auth");
const { searchLimiter, searchUserLimiter } = require("../middleware/rateLimit");
const {
  listArticles,
  listArticlesAdmin,
  getArticle,
  createArticle,
  updateArticle,
  deleteArticle,
  semanticSearch,
  ALLOWED_CATEGORIES,
} = require("../controllers/helpArticleController");

const router = express.Router();

// Public read routes (no auth required for browsing published articles).
router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    query("category").optional().trim(),
    query("tag").optional().trim(),
    query("search").optional().trim(),
  ],
  listArticles
);

router.get(
  "/search",
  searchLimiter,
  auth,
  searchUserLimiter,
  [
    query("q").optional().trim().isLength({ max: 200 }).withMessage("Query must be 200 characters or fewer"),
    query("limit").optional().isInt({ min: 1, max: 20 }).toInt(),
  ],
  semanticSearch
);

router.get(
  "/admin",
  [auth, allowRoles("admin"),
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    query("category").optional().trim(),
  ],
  listArticlesAdmin
);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid article id")],
  getArticle
);

// Admin-only write routes.
router.use(auth, allowRoles("admin"));

router.post(
  "/",
  [
    body("title").trim().notEmpty().withMessage("Title is required").isLength({ max: 200 }),
    body("content").optional().trim().isString(),
    body("summary").optional().trim().isLength({ max: 500 }),
    body("category").optional().trim().isIn(ALLOWED_CATEGORIES),
    body("tags").optional().isArray({ max: 20 }),
    body("tags.*").optional().trim().isLength({ max: 50 }),
    body("isPublished").optional().isBoolean(),
  ],
  createArticle
);

router.patch(
  "/:id",
  [
    param("id").isMongoId().withMessage("Invalid article id"),
    body("title").optional().trim().isLength({ max: 200 }),
    body("content").optional().trim().isString(),
    body("summary").optional().trim().isLength({ max: 500 }),
    body("category").optional().trim().isIn(ALLOWED_CATEGORIES),
    body("tags").optional().isArray({ max: 20 }),
    body("tags.*").optional().trim().isLength({ max: 50 }),
    body("isPublished").optional().isBoolean(),
  ],
  updateArticle
);

router.delete(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid article id")],
  deleteArticle
);

module.exports = router;
