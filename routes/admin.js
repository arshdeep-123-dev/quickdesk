const express = require("express");
const router = express.Router();
const { protect, authorizeRoles } = require("../config/authMiddleware");
const User = require("../models/User");
const Category = require("../models/Category");
const Ticket = require("../models/Ticket");

router.get('/admin-dashboard', async (req, res) => {
    try {
        // Example: Get the last 7 days' data from DB
        const last7Days = await getLast7DaysData(); 
        // last7Days should be an array like: 
        // [{ date: '2025-07-27', count: 5 }, { date: '2025-07-28', count: 8 }, ...]

        res.render('admin-dashboard', { last7Days });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});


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

// View upgrade requests
router.get("/requests", protect, authorizeRoles("admin"), async (req, res) => {
    const requests = await User.find({ upgradeRequest: { $ne: null } });
    res.render("admin-requests", { user: req.user, requests });
});

// Approve request
router.post("/requests/:id/approve", protect, authorizeRoles("admin"), async (req, res) => {
    const u = await User.findById(req.params.id);
    u.role = u.upgradeRequest;
    u.upgradeRequest = null;
    await u.save();
    res.redirect("/admin/requests");
});

// Reject request
router.post("/requests/:id/reject", protect, authorizeRoles("admin"), async (req, res) => {
    await User.findByIdAndUpdate(req.params.id, { upgradeRequest: null });
    res.redirect("/admin/requests");
});

router.get("/dashboard", protect, authorizeRoles("admin"), async (req, res) => {
    try {
    const totalTickets = await Ticket.countDocuments();
    const openTickets = await Ticket.countDocuments({ status: "Open" });
    const inProgressTickets = await Ticket.countDocuments({ status: "In Progress" });
    const resolvedTickets = await Ticket.countDocuments({ status: "Resolved" });
    const totalUsers = await User.countDocuments();
    const agentsCount = await User.countDocuments({ role: "agent" });

    // Last 7 days tickets
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
        const day = new Date();
        day.setDate(day.getDate() - i);
        const start = new Date(day.setHours(0, 0, 0, 0));
        const end = new Date(day.setHours(23, 59, 59, 999));
        const count = await Ticket.countDocuments({ createdAt: { $gte: start, $lte: end } });
        last7Days.push({
            date: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            count
        });
    }

    // Recent Activity
    const recentActivity = await Ticket.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate("createdBy", "name email");

    res.render("admin-dashboard", {
        user: req.user,
        stats: {
            totalTickets,
            openTickets,
            inProgressTickets,
            resolvedTickets,
            totalUsers,
            agentsCount
        }
    });
    
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }

});


module.exports = router;
