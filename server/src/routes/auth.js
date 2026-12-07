const express = require("express");
const { body } = require("express-validator");
const { auth } = require("../middleware/auth");
const { apiLimiter, authLimiter } = require("../middleware/rateLimit");
const {
  register,
  login,
  logout,
  me,
} = require("../controllers/authController");

const router = express.Router();

router.use(apiLimiter);

router.post(
  "/register",
  authLimiter,
  [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name is required")
      .isLength({ max: 100 })
      .withMessage("Name must be under 100 characters"),
    body("email")
      .trim()
      .toLowerCase()
      .isEmail()
      .withMessage("Valid email is required"),
    body("password")
      .isString()
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters"),
  ],
  register
);

router.post(
  "/login",
  authLimiter,
  [
    body("email").trim().toLowerCase().isEmail().withMessage("Valid email is required"),
    body("password").isString().notEmpty().withMessage("Password is required"),
  ],
  login
);

router.post("/logout", auth, logout);
router.get("/me", auth, me);

module.exports = router;
