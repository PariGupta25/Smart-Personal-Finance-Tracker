const expenseModel = require("../models/expenseModel");

async function addExpense(req, res) {

    try {

        const user_id = req.user.user_id;

        const {
            category,
            amount,
            expense_date,
            notes
        } = req.body;

        await expenseModel.addExpense(
            user_id,
            category,
            amount,
            expense_date,
            notes
        );

        res.status(201).json({
            message: "Expense added successfully"
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }
}
async function getAllExpenses(req, res) {

    try {

        const user_id = req.user.user_id;

        const expenses = await expenseModel.getAllExpenses(user_id);

        res.status(200).json(expenses);

    }

    catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

}

async function updateExpense(req, res) {

    try {

        const user_id = req.user.user_id;
        const expense_id = req.params.id;

        const { category, amount, expense_date, notes } = req.body;

        const result = await expenseModel.updateExpense(
            expense_id,
            user_id,
            category,
            amount,
            expense_date,
            notes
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

        res.status(500).json({
            error: err.message
        });

    }

}

async function deleteExpense(req, res) {

    try {

        const user_id = req.user.user_id;
        const expense_id = req.params.id;

        const result = await expenseModel.deleteExpense(
            expense_id,
            user_id
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Expense not found"
            });
        }

        res.json({
            message: "Expense deleted successfully"
        });

    } catch (err) {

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