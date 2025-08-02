const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Protect routes - ensure the user is logged in
 */
const protect = async (req, res, next) => {
    let token = req.cookies.token;

    if (!token) {
        return res.redirect("/login");
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Find user from decoded token
        const user = await User.findById(decoded.id).select("-password");

        // If no user found, redirect to login
        if (!user) {
            return res.redirect("/login");
        }

        // Attach user to request
        req.user = user;

        // ✅ For debugging in development
        // console.log("Authenticated User:", {
        //     id: req.user._id.toString(),
        //     name: req.user.name,
        //     role: req.user.role
        // });

        next();
    } catch (err) {
        console.error("Auth error:", err.message);
        res.redirect("/login");
    }
};

/**
 * Authorize based on user roles
 */
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(403).send("Not authorized - no user found");
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).send("Not authorized for this role");
        }

        next();
    };
};

module.exports = { protect, authorizeRoles };
