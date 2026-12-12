const express = require("express");
const { param } = require("express-validator");
const { auth, allowRoles } = require("../middleware/auth");
const { generateAIDraft } = require("../controllers/aiReplyController");

const router = express.Router();

router.use(auth);

router.post(
  "/:id/ai-reply-draft",
  [param("id").isMongoId().withMessage("Invalid ticket id")],
  allowRoles("admin", "agent"),
  generateAIDraft
);

module.exports = router;
