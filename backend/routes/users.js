const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");
const db = require("../models");
const ROLES = require("../constants/roles");

router.use(authMiddleware);
router.use(adminMiddleware);

router.get("/", async (req, res) => {
  try {
    const users = await db.User.findAll({
      attributes: ["id", "email", "role"],
      order: [["createdAt", "DESC"]],
    });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

router.put("/:id/role", async (req, res) => {
  const { role } = req.body;

  if (!role || (role !== ROLES.ADMIN && role !== ROLES.USER)) {
    return res.status(400).json({ error: "Role must be 'admin' or 'user'" });
  }

  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ error: "You cannot change your own role" });
    }

    user.role = role;
    await user.save();

    res.json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update user role" });
  }
});

module.exports = router;

