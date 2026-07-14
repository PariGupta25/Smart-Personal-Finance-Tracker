const bcrypt = require("bcrypt");
const userModel = require("../models/userModel");
const jwt = require("jsonwebtoken");

async function register(req, res) {
    try {
        const { full_name, email, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        await userModel.createUser(
            full_name,
            email,
            hashedPassword
        );

        res.status(201).json({
            message: "User Registered Successfully"
        });

    } catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
}

module.exports = {
    register
};
async function login(req, res) {
    try {
        const { email, password } = req.body;

        const user = await userModel.findUserByEmail(email);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid password"
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        res.json({
            message: "Login Successful",
            token
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
}
module.exports = {
    register,
    login
};