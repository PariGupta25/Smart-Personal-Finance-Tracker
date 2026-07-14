const authRoutes = require("./routes/authRoutes");
const express = require("express");
const cors = require("cors");
const authenticateToken = require("./middleware/authMiddleware");
const incomeRoutes = require("./routes/incomeRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/income", incomeRoutes);
app.use("/api/expense", expenseRoutes);
app.use("/api/dashboard", dashboardRoutes);
// Test route
app.get("/", (req, res) => {
    res.send("Finance Tracker Backend is Running ");
});

module.exports = app;
//TEST ROUTE FOR DATABASE CONNECTION
const db = require("./config/db");

app.get("/test-db", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 + 1 AS result");
        res.send(rows);
    } catch (err) {
        res.status(500).send(err.message);
    }
});
app.get("/api/profile", authenticateToken, (req, res) => {
    res.json({
        message: "Welcome!",
        user: req.user
    });
});