const budgetModel = require("../models/budgetModel");

async function setBudget(req, res) {
    try {
        const user_id = req.user.user_id;
        const category = typeof req.body?.category === "string" ? req.body.category.trim() : "";
        const monthlyLimit = Number(req.body?.monthly_limit);

        if (!category) {
            return res.status(400).json({ message: "Category is required." });
        }
        if (!Number.isFinite(monthlyLimit) || monthlyLimit <= 0) {
            return res.status(400).json({ message: "Monthly limit must be a positive number." });
        }

        await budgetModel.upsertBudget(user_id, category, monthlyLimit);

        res.status(200).json({ message: "Budget saved successfully" });
    } catch (err) {
        console.error("Set budget error:", err);
        res.status(500).json({ error: err.message });
    }
}

async function getAllBudgets(req, res) {
    try {
        const user_id = req.user.user_id;
        const budgets = await budgetModel.getAllBudgets(user_id);
        res.status(200).json(budgets);
    } catch (err) {
        console.error("Get budgets error:", err);
        res.status(500).json({ error: err.message });
    }
}

async function deleteBudget(req, res) {
    try {
        const user_id = req.user.user_id;
        const budget_id = req.params.id;
        const result = await budgetModel.deleteBudget(budget_id, user_id);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Budget not found" });
        }

        res.json({ message: "Budget deleted successfully" });
    } catch (err) {
        console.error("Delete budget error:", err);
        res.status(500).json({ error: err.message });
    }
}

module.exports = {
    setBudget,
    getAllBudgets,
    deleteBudget
};
