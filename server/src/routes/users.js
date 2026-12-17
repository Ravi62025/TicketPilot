const express = require("express");
const { body, param, query } = require("express-validator");
const { auth, allowRoles } = require("../middleware/auth");
const { apiLimiter } = require("../middleware/rateLimit");
const {
  listUsers,
  createUser,
  toggleUserStatus,
} = require("../controllers/userController");

const router = express.Router();

router.use(auth, allowRoles("admin"), apiLimiter);

router.get(
  "/",
  [
    query("page").optional({ checkFalsy: true }).isInt({ min: 1 }).toInt(),
    query("limit").optional({ checkFalsy: true }).isInt({ min: 1, max: 100 }).toInt(),
    query("role").optional({ checkFalsy: true }).trim().isIn(["customer", "agent", "admin"]).withMessage("Invalid role"),
    query("status").optional({ checkFalsy: true }).trim().isIn(["active", "deactivated"]).withMessage("Invalid status"),
    query("search").optional({ checkFalsy: true }).trim(),
  ],
  listUsers
);

router.post(
  "/",
  [
    body("name").trim().notEmpty().withMessage("Name is required").isLength({ max: 100 }).withMessage("Name must be under 100 characters"),
    body("email").trim().toLowerCase().isEmail().withMessage("Valid email is required"),
    body("password").isString().isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
  ],
  createUser
);

router.patch(
  "/:id/status",
  [
    param("id").isMongoId().withMessage("Invalid user id"),
    body("isActive").isBoolean().withMessage("isActive must be a boolean"),
  ],
  toggleUserStatus
);

module.exports = router;
