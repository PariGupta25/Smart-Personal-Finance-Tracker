const expenseModel = require("../models/expenseModel");
const { validateTransactionPayload } = require("../utils/validateTransaction");

async function addExpense(req, res) {
    try {
        const user_id = req.user.user_id;
        const { error, data } = validateTransactionPayload(req.body, "category");

        if (error) {
            return res.status(400).json({ message: error });
        }

        const result = await expenseModel.addExpense(
            user_id,
            data.label,
            data.amount,
            data.date,
            data.notes
        );

        res.status(201).json({
            message: "Expense added successfully",
            expense_id: result.insertId
        });
    } catch (err) {
        console.error("Add expense error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function getAllExpenses(req, res) {
    try {
        const user_id = req.user.user_id;
        const { month, search, sort } = req.query;
        const expenses = await expenseModel.getAllExpenses(user_id, month, search, sort);

        res.status(200).json(expenses);
    } catch (err) {
        console.error("Get all expenses error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function updateExpense(req, res) {
    try {
        const user_id = req.user.user_id;
        const expense_id = req.params.id;
        const { error, data } = validateTransactionPayload(req.body, "category");

        if (error) {
            return res.status(400).json({ message: error });
        }

        const result = await expenseModel.updateExpense(
            expense_id,
            user_id,
            data.label,
            data.amount,
            data.date,
            data.notes
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.json({
            message: "Expense updated successfully"
        });
    } catch (err) {
        console.error("Update expense error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function deleteExpense(req, res) {
    try {
        const user_id = req.user.user_id;
        const expense_id = req.params.id;

        const result = await expenseModel.deleteExpense(expense_id, user_id);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.json({
            message: "Expense deleted successfully"
        });
    } catch (err) {
        console.error("Delete expense error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

module.exports = {
    addExpense,
    getAllExpenses,
    updateExpense,
    deleteExpense
};
