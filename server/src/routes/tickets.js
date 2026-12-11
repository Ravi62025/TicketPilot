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
    query("page").optional().isInt({ min: 1 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
    query("search").optional().trim(),
    query("status").optional().trim().isIn(["open", "in_progress", "resolved", "closed"]),
    query("priority").optional().trim().isIn(["low", "medium", "high", "urgent"]),
    query("category").optional().trim(),
    query("assignedAgent").optional().trim(),
    query("sort").optional().trim(),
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
