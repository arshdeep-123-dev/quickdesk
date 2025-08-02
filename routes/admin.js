const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../config/authMiddleware");
const User = require("../models/User");
const Category = require("../models/Category");

// Admin dashboard
router.get("/", protect, authorizeRoles("admin"), async (req, res) => {
    const users = await User.find();
    const categories = await Category.find();
    res.render("admin-panel", { user: req.user, users, categories });
});

// Add category
router.post("/categories", protect, authorizeRoles("admin"), async (req, res) => {
    await Category.create({ name: req.body.name, description: req.body.description });
    res.redirect("/admin");
});

module.exports = router;
