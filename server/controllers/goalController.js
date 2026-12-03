const goalModel = require("../models/goalModel");

async function createGoal(req, res) {
    try {
        const user_id = req.user.user_id;
        const goal_name = typeof req.body?.goal_name === "string" ? req.body.goal_name.trim() : "";
        const targetAmount = Number(req.body?.target_amount);
        const target_date = typeof req.body?.target_date === "string" && req.body.target_date.trim()
            ? req.body.target_date.trim()
            : null;

        if (!goal_name) {
            return res.status(400).json({ message: "Goal name is required." });
        }
        if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
            return res.status(400).json({ message: "Target amount must be a positive number." });
        }
        if (target_date && !/^\d{4}-\d{2}-\d{2}$/.test(target_date)) {
            return res.status(400).json({ message: "Target date must be in YYYY-MM-DD format." });
        }

        const result = await goalModel.createGoal(user_id, goal_name, targetAmount, target_date);
        res.status(201).json({
            message: "Savings goal created successfully",
            goal_id: result.insertId
        });
    } catch (err) {
        console.error("Create goal error:", err);
        res.status(500).json({ error: err.message });
    }
}

async function getAllGoals(req, res) {
    try {
        const user_id = req.user.user_id;
        const goals = await goalModel.getAllGoals(user_id);
        res.status(200).json(goals);
    } catch (err) {
        console.error("Get goals error:", err);
        res.status(500).json({ error: err.message });
    }
}

async function contributeToGoal(req, res) {
    try {
        const user_id = req.user.user_id;
        const goal_id = req.params.id;
        const amount = Number(req.body?.amount);
        const expense_date = typeof req.body?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
            ? req.body.date
            : new Date().toISOString().slice(0, 10);

        if (!Number.isFinite(amount) || amount <= 0) {
            return res.status(400).json({ message: "Contribution amount must be positive." });
        }

        const result = await goalModel.contributeToGoal(goal_id, user_id, amount, expense_date);
        if (result.notFound) {
            return res.status(404).json({ message: "Savings goal not found." });
        }

        res.json({
            message: "Contribution recorded via ACID transaction",
            ...result
        });
    } catch (err) {
        console.error("Contribute goal error:", err);
        res.status(500).json({ error: err.message });
    }
}

async function deleteGoal(req, res) {
    try {
        const user_id = req.user.user_id;
        const goal_id = req.params.id;
        const result = await goalModel.deleteGoal(goal_id, user_id);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Savings goal not found." });
        }

        res.json({ message: "Savings goal deleted successfully" });
    } catch (err) {
        console.error("Delete goal error:", err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    createGoal,
    getAllGoals,
    contributeToGoal,
    deleteGoal
};
