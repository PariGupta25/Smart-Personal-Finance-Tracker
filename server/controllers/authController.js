const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const userModel = require("../models/userModel");

async function register(req, res) {
    try {
        const full_name = req.body?.full_name?.trim();
        const email = req.body?.email?.trim().toLowerCase();
        const password = req.body?.password;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "Full name, email, and password are required."
            });
        }

        const existingUser = await userModel.findUserByEmail(email);
        if (existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await userModel.createUser(
            full_name,
            email,
            hashedPassword
        );

        res.status(201).json({
            message: "User Registered Successfully",
            user_id: result.insertId
        });
    } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({
            error: error.message || "Registration failed"
        });
    }
}

async function login(req, res) {
    try {
        const email = req.body?.email?.trim().toLowerCase();
        const password = req.body?.password;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const user = await userModel.findUserByEmail(email);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid password"
            });
        }

        const token = jwt.sign(
            { user_id: user.user_id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login Successful",
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email
            }
        });
    } catch (err) {
        console.error("Login error:", err);
        res.status(500).json({
            error: err.message || "Login failed"
        });
    }
}

function getMonthOffsetDate(monthsAgo, day) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

async function demoLogin(req, res) {
    const demoEmail = "demo@fintrack.app";
    const demoName = "Demo User";

    try {
        let user = await userModel.findUserByEmail(demoEmail);

        if (!user) {
            const hashedPassword = await bcrypt.hash("Demo@12345", 10);
            const result = await userModel.createUser(demoName, demoEmail, hashedPassword);
            user = {
                user_id: result.insertId,
                full_name: demoName,
                email: demoEmail
            };
        }

        const [existingInc] = await db.execute(
            "SELECT COUNT(*) AS cnt FROM income WHERE user_id = ?",
            [user.user_id]
        );

        if (Number(existingInc[0]?.cnt || 0) === 0) {
            const conn = await db.getConnection();
            try {
                await conn.beginTransaction();

                const sampleIncome = [
                    ["Salary", 65000, getMonthOffsetDate(0, 1), "Monthly salary credit"],
                    ["Freelance", 14500, getMonthOffsetDate(0, 5), "SQL consulting project"],
                    ["Salary", 65000, getMonthOffsetDate(1, 1), "Previous month salary"],
                    ["Investments", 4200, getMonthOffsetDate(1, 15), "Dividend payout"],
                    ["Salary", 62000, getMonthOffsetDate(2, 1), "Monthly salary credit"]
                ];
                for (const row of sampleIncome) {
                    await conn.execute(
                        "INSERT INTO income (user_id, source, amount, income_date, notes) VALUES (?, ?, ?, ?, ?)",
                        [user.user_id, ...row]
                    );
                }

                const sampleExpenses = [
                    ["Rent & Housing", 18000, getMonthOffsetDate(0, 2), "Monthly apartment rent"],
                    ["Food & Dining", 6400, getMonthOffsetDate(0, 4), "Groceries and meals"],
                    ["Transport", 2300, getMonthOffsetDate(0, 6), "Metro and fuel"],
                    ["Utilities & Bills", 3100, getMonthOffsetDate(0, 8), "Electricity and broadband"],
                    ["Shopping", 4500, getMonthOffsetDate(1, 12), "Office supplies"],
                    ["Food & Dining", 5800, getMonthOffsetDate(1, 18), "Groceries"],
                    ["Rent & Housing", 18000, getMonthOffsetDate(2, 2), "Apartment rent"]
                ];
                for (const row of sampleExpenses) {
                    await conn.execute(
                        "INSERT INTO expense (user_id, category, amount, expense_date, notes) VALUES (?, ?, ?, ?, ?)",
                        [user.user_id, ...row]
                    );
                }

                const sampleBudgets = [
                    ["Food & Dining", 8000],
                    ["Rent & Housing", 18500],
                    ["Transport", 4000],
                    ["Utilities & Bills", 3500]
                ];
                for (const [cat, limit] of sampleBudgets) {
                    await conn.execute(
                        `INSERT INTO budgets (user_id, category, monthly_limit)
                         VALUES (?, ?, ?)
                         ON DUPLICATE KEY UPDATE monthly_limit = VALUES(monthly_limit)`,
                        [user.user_id, cat, limit]
                    );
                }

                await conn.execute(
                    `INSERT INTO savings_goals (user_id, goal_name, target_amount, saved_amount, target_date, status)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [user.user_id, "Emergency Fund", 100000, 35000, getMonthOffsetDate(-6, 1), "Active"]
                );

                await conn.execute(
                    `INSERT INTO transaction_audit_log (user_id, action_type, entity_name, record_id, details)
                     VALUES (?, 'INSERT', 'users', ?, 'Initialized demo dataset via ACID transaction')`,
                    [user.user_id, user.user_id]
                );

                await conn.commit();
            } catch (seedErr) {
                await conn.rollback();
                throw seedErr;
            } finally {
                conn.release();
            }
        }

        const token = jwt.sign(
            { user_id: user.user_id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Demo Login Successful",
            token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email
            }
        });
    } catch (err) {
        console.error("Demo login error:", err);
        res.status(500).json({ error: err.message || "Demo login failed" });
    }
}

module.exports = {
    register,
    login,
    demoLogin
};
