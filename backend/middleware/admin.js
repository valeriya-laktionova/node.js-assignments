const ROLES = require("../constants/roles");

function adminMiddleware(req, res, next) {
  if (req.user.role !== ROLES.ADMIN) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
}

module.exports = adminMiddleware;

