const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Auth middleware: verifies the JWT in the httpOnly cookie, then loads the user
 * from the database on every request so deactivation takes effect immediately.
 * Uses the role from the database (not the token) and rejects missing or
 * deactivated users with 401.
 */
const auth = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("name email role isActive");
    if (!user) {
      return res.status(401).json({ success: false, message: "User not found" });
    }
    if (user.isActive === false) {
      return res.status(401).json({ success: false, message: "Your account has been deactivated" });
    }

      req.user = { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
    next();
  } 
  catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

/**
 * Role middleware: allows access only to listed roles. Use after auth.
 */
const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Not authenticated" });
  }
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: "Forbidden: insufficient role" });
  }
  next();
};

module.exports = { auth, allowRoles };
