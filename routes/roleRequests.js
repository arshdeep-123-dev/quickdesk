const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../config/authMiddleware");

// Temporary in-memory store
let roleRequests = [];

// Show request form (for customers)
router.get("/request", protect, (req, res) => {
    res.render("request-role", { user: req.user });
});

// Handle request submission
router.post("/request", protect, (req, res) => {
    roleRequests.push({
        id: Date.now(),
        userName: req.user.name,
        currentRole: req.user.role,
        requestedRole: req.body.requestedRole,
        reason: req.body.reason,
        status: "Pending"
    });
    res.redirect("/dashboard"); // Redirect to dashboard after submission
});

// Show all requests (admin)
router.get("/admin", protect, authorizeRoles("admin"), (req, res) => {
    res.render("role-requests", { user: req.user, requests: roleRequests });
});

module.exports = router;
