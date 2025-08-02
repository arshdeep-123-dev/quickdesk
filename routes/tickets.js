const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");

const Ticket = require("../models/Ticket");
const { protect, authorizeRoles } = require("../config/authMiddleware");
const sendMockEmail = require("../config/notify");

// Multer storage config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/");
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage });

/**
 * SHOW CREATE TICKET FORM (Customer)
 */
router.get("/create", protect, (req, res) => {
    res.render("create-ticket", { user: req.user });
});


/**
 * CREATE TICKET (Customer)
 */
router.post("/create", protect, upload.single("attachment"), async (req, res) => {
    try {
        const ticket = new Ticket({
            title: req.body.title,
            description: req.body.description,
            category: req.body.category,
            status: "Open",
            createdBy: req.user._id,
            attachment: req.file ? req.file.filename : null
        });
        await ticket.save();
        res.redirect("/tickets");
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }
});

/**
 * AGENT DASHBOARD - View tickets assigned to logged-in agent (with filters)
 */
router.get("/agent", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        let query = {
            $or: [
                { assignedTo: req.user._id },
                { assignedTo: null }
            ]
        };


        if (req.query.status && req.query.status !== "All") {
            query.status = req.query.status;
        }

        if (req.query.search) {
            query.title = { $regex: req.query.search, $options: "i" };
        }

        const tickets = await Ticket.find(query)
            .populate("createdBy", "name email")
            .populate("assignedTo", "name email")
            .sort({ createdAt: -1 });

        res.render("dashboard", {
            user: req.user,
            tickets
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }
});

/**
 * AGENT - Claim Ticket
 */
router.post("/:id/claim", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        await Ticket.findByIdAndUpdate(req.params.id, {
            assignedTo: req.user._id
        });
        res.redirect("/tickets/agent");
    } catch (error) {
        console.error(error);
        res.status(500).send("Server Error");
    }
});

/**
 * AGENT - Update ticket status
 */
router.post("/:id/status", protect, authorizeRoles("agent"), async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate("createdBy", "email");
        ticket.status = req.body.status;
        await ticket.save();

        // Notify ticket owner
        sendMockEmail(ticket.createdBy.email, "Ticket Status Updated", `Your ticket "${ticket.title}" status is now "${ticket.status}".`);

        res.redirect("/tickets/agent");
    } catch (error) {
        console.error(error);
        res.status(500).send("Error updating ticket");
    }
});

/**
 * CUSTOMER - View own tickets (with filters)
 */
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
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading tickets");
    }
});

/**
 * VIEW TICKET DETAILS
 */
router.get("/:id", protect, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id)
            .populate("createdBy", "name")
            .populate("assignedTo", "name")
            .populate("comments.user", "name");

        // Restrict customers from viewing others' tickets
        if (req.user.role === "customer" && ticket.createdBy._id.toString() !== req.user._id.toString()) {
            return res.status(403).send("Not authorized to view this ticket");
        }

        res.render("ticket-detail", { user: req.user, ticket });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading ticket");
    }
});

/**
 * ADD COMMENT TO TICKET
 */
router.post("/:id/comment", protect, async (req, res) => {
    try {
        const ticket = await Ticket.findById(req.params.id).populate("createdBy", "email");
        ticket.comments.push({
            user: req.user._id,
            message: req.body.message
        });
        await ticket.save();

        // Notify relevant party
        if (req.user.role === "agent") {
            sendMockEmail(ticket.createdBy.email, "New Reply on Ticket", `Agent replied to your ticket "${ticket.title}".`);
        }

        res.redirect(`/tickets/${ticket._id}`);
    } catch (error) {
        console.error(error);
        res.status(500).send("Error adding comment");
    }
});

module.exports = router;

