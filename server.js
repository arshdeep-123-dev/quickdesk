const express = require("express");
const app = express();
const mongoose = require("mongoose");
const cookieParser = require("cookie-parser");
const methodOverride = require("method-override");
const path = require("path");
require("dotenv").config();

const roleRequests = require("./routes/roleRequests");
app.use("/role-requests", roleRequests);



app.get("/", (req, res) => {
    res.render("index");
});


// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// View engine
app.set("view engine", "ejs");

// Routes
app.use("/", require("./routes/auth"));
app.use("/tickets", require("./routes/tickets"));
app.use("/admin", require("./routes/admin"));
app.use("/profile", require("./routes/profile"));
app.use("/uploads", express.static("uploads"));



// DB connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("MongoDB connected"))
    .catch(err => console.log(err));

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
