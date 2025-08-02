const express = require("express");
const router = express.Router();
const { protect } = require("../config/authMiddleware");
const User = require("../models/User");

// Profile page
router.get("/", protect, async (req, res) => {
    res.render("profile", { user: req.user });
});

// Update profile
router.post("/update", protect, async (req, res) => {
    const { name, categoryInterest, language } = req.body;
    await User.findByIdAndUpdate(req.user._id, { name, categoryInterest, language });
    res.redirect("/profile");
});

// Request role upgrade
router.post("/upgrade", protect, async (req, res) => {
    const { roleRequested } = req.body;
    await User.findByIdAndUpdate(req.user._id, { upgradeRequest: roleRequested });
    res.redirect("/profile");
});

module.exports = router;
