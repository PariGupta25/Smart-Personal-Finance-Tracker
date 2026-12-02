const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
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

module.exports = {
    register,
    login
};
