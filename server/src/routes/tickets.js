const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, allowRoles } = require("../middleware/auth");
const {
  listTickets,
  listAgents,
  getTicket,
  createTicket,
  updateTicket,
} = require("../controllers/ticketController");

const router = express.Router();

router.use(auth);

router.get(
  "/agents",
  allowRoles("admin", "agent"),
  listAgents
);

router.get(
  "/",
  [
    query("page").optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
    query("limit").optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt(),
    query("search").optional({ checkFalsy: true }).trim(),
    query("status")
      .optional({ checkFalsy: true })
      .trim()
      .isIn(["open", "in_progress", "resolved", "closed"])
      .withMessage("Invalid status"),
    query("priority")
      .optional({ checkFalsy: true })
      .trim()
      .isIn(["low", "medium", "high", "urgent"])
      .withMessage("Invalid priority"),
    query("category")
      .optional({ checkFalsy: true })
      .trim()
      .isIn(["general", "billing", "technical", "feature", "bug"])
      .withMessage("Invalid category"),
    query("assignedAgent")
      .optional({ checkFalsy: true })
      .trim()
      .custom((value) => {
        if (value === "me" || value === "unassigned") {
          return true;
        }
        // Must be a valid Mongo ObjectId.
        return /^[0-9a-fA-F]{24}$/.test(value);
      })
      .withMessage("assignedAgent must be 'me', 'unassigned' or a valid Mongo id"),
    query("sort").optional({ checkFalsy: true }).trim(),
  ],
  listTickets
);

router.post(
  "/",
  [
    body("subject")
      .trim()
      .isString()
      .isLength({ min: 1, max: 200 })
      .withMessage("Subject must be 1-200 characters"),
    body("description")
      .trim()
      .isString()
      .isLength({ min: 1, max: 5000 })
      .withMessage("Description must be 1-5000 characters"),
  ],
  createTicket
);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid ticket id")],
  getTicket
);

router.patch(
  "/:id",
  [
    param("id").isMongoId().withMessage("Invalid ticket id"),
    body("status").optional().trim().isIn(["open", "in_progress", "resolved", "closed"]),
    body("priority").optional().trim().isIn(["low", "medium", "high", "urgent"]),
    body("category").optional().trim().isIn(["general", "billing", "technical", "feature", "bug"]),
    body("sentiment").optional().trim().isIn(["positive", "neutral", "negative"]),
    body("assignedAgent")
      .optional({ values: "null" })
      .isMongoId()
      .withMessage("Invalid agent id"),
    body("subject")
      .optional()
      .trim()
      .isString()
      .isLength({ min: 1, max: 200 })
      .withMessage("Subject must be 1-200 characters"),
    body("description")
      .optional()
      .trim()
      .isString()
      .isLength({ min: 1, max: 5000 })
      .withMessage("Description must be 1-5000 characters"),
  ],
  updateTicket
);

module.exports = router;
