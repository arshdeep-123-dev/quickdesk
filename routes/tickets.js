const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const Ticket = require("../models/Ticket");
const { protect, authorizeRoles } = require("../config/authMiddleware");
const sendMockEmail = require("../config/notify");


// Multer config for file uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "public/uploads");
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

// Agent dashboard: view all tickets
router.get("/agent", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        const tickets = await Ticket.find().populate("createdBy", "name");
        res.render("agent-dashboard", { user: req.user, tickets });
    } catch (err) {
        res.send("Error loading agent dashboard: " + err.message);
    }
});

// Agent update ticket status
router.post("/:id/status", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate("createdBy", "email");
        ticket.status = req.body.status;
        await ticket.save();

        // Mock email to ticket owner
        sendMockEmail(ticket.createdBy.email, "Ticket Status Updated", `Your ticket "${ticket.title}" status is now "${ticket.status}".`);

        res.redirect("/tickets/agent");
    } catch (err) {
        res.send("Error updating ticket: " + err.message);
    }
});


// Get all tickets for logged-in user (with search/filter)
router.get("/", protect, async (req, res) => {
    try {
        let query = { createdBy: req.user._id };
        
        if (req.query.status && req.query.status !== "All") {
            query.status = req.query.status;
        }

        if (req.query.search) {
            query.title = { $regex: req.query.search, $options: "i" };
        }

        const tickets = await Ticket.find(query);
        res.render("dashboard", { user: req.user, tickets });
    } catch (err) {
        res.send("Error loading tickets: " + err.message);
    }
});

// Agent dashboard: view all tickets with filters
router.get("/agent", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        let query = {};
        
        if (req.query.status && req.query.status !== "All") {
            query.status = req.query.status;
        }

        if (req.query.search) {
            query.title = { $regex: req.query.search, $options: "i" };
        }

        const tickets = await Ticket.find(query).populate("createdBy", "name");
        res.render("agent-dashboard", { user: req.user, tickets });
    } catch (err) {
        res.send("Error loading agent dashboard: " + err.message);
    }
});

// View ticket details
router.get("/:id", protect, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id)
            .populate("createdBy", "name")
            .populate("assignedTo", "name")
            .populate("comments.user", "name");

        // Ensure end-user sees only their own tickets unless agent/admin
        if (req.user.role === "end-user" && ticket.createdBy._id.toString() !== req.user._id.toString()) {
            return res.send("Not authorized to view this ticket");
        }

        res.render("ticket-detail", { user: req.user, ticket });
    } catch (err) {
        res.send("Error loading ticket: " + err.message);
    }
});

// Add comment to ticket
router.post("/:id/comment", protect, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate("createdBy", "email");
        ticket.comments.push({
            user: req.user._id,
            message: req.body.message
        });
        await ticket.save();

        // Send mock email to owner (if commenter is agent) or to agent (if commenter is user)
        if (req.user.role === "agent") {
            sendMockEmail(ticket.createdBy.email, "New Reply on Ticket", `Agent replied to your ticket "${ticket.title}".`);
        }

        res.redirect(`/tickets/${ticket._id}`);
    } catch (err) {
        res.send("Error adding comment: " + err.message);
    }
});


// Create new ticket
router.post("/create", protect, upload.single("attachment"), async (req, res) => {
    try {
        const { title, description, category } = req.body;
        const ticket = await Ticket.create({
            title,
            description,
            category,
            createdBy: req.user._id,
            attachment: req.file ? req.file.filename : null
        });

// Mock email to user
        sendMockEmail(req.user.email, "Ticket Created", `Your ticket "${title}" has been created.`);

        res.redirect("/tickets");
    } catch (err) {
        res.send("Error creating ticket: " + err.message);
    }
});

module.exports = router;
