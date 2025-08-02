const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Register Page
router.get("/register", (req, res) => res.render("register"));

// Register User
router.post("/register", async (req, res) => {
    const { name, email, password, role } = req.body;
    try {
        const user = await User.create({ name, email, password, role });
        res.redirect("/login");
    } catch (err) {
        res.send("Error: " + err.message);
    }
});

// Login Page
router.get("/login", (req, res) => res.render("login"));

// Login User
router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if (!user || !(await user.matchPassword(password))) {
            return res.send("Invalid credentials");
        }
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
        res.cookie("token", token, { httpOnly: true });

        // Role-based redirect
        if (user.role === "admin") {
            res.redirect("/admin");
        } else if (user.role === "agent") {
            res.redirect("/tickets/agent");
        } else {
            res.redirect("/tickets");
        }
    } catch (err) {
        res.send("Error: " + err.message);
    }
});

// Logout
router.get("/logout", (req, res) => {
    res.clearCookie("token");
    res.redirect("/login");
});

module.exports = router;
