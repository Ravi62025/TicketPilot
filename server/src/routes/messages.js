const express = require("express");
const { param } = require("express-validator");
const { auth } = require("../middleware/auth");
const { listMessages } = require("../controllers/messageController");

const router = express.Router();

router.use(auth);

router.get(
  "/:id/messages",
  [param("id").isMongoId().withMessage("Invalid ticket id")],
  listMessages
);

module.exports = router;
