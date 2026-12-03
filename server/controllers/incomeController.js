const incomeModel = require("../models/incomeModel");
const { validateTransactionPayload } = require("../utils/validateTransaction");

async function addIncome(req, res) {
    try {
        const user_id = req.user.user_id;
        const { error, data } = validateTransactionPayload(req.body, "source");

        if (error) {
            return res.status(400).json({ message: error });
        }

        const result = await incomeModel.addIncome(
            user_id,
            data.label,
            data.amount,
            data.date,
            data.notes
        );

        res.status(201).json({
            message: "Income added successfully",
            income_id: result.insertId
        });
    } catch (err) {
        console.error("Add income error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function getAllIncome(req, res) {
    try {
        const user_id = req.user.user_id;
        const { month, search, sort } = req.query;
        const income = await incomeModel.getAllIncome(user_id, month, search, sort);

        res.status(200).json(income);
    } catch (err) {
        console.error("Get all income error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function updateIncome(req, res) {
    try {
        const user_id = req.user.user_id;
        const income_id = req.params.id;
        const { error, data } = validateTransactionPayload(req.body, "source");

        if (error) {
            return res.status(400).json({ message: error });
        }

        const result = await incomeModel.updateIncome(
            income_id,
            user_id,
            data.label,
            data.amount,
            data.date,
            data.notes
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income not found"
            });
        }

        res.json({
            message: "Income updated successfully"
        });
    } catch (err) {
        console.error("Update income error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

async function deleteIncome(req, res) {
    try {
        const user_id = req.user.user_id;
        const income_id = req.params.id;

        const result = await incomeModel.deleteIncome(income_id, user_id);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income not found"
            });
        }

        res.json({
            message: "Income deleted successfully"
        });
    } catch (err) {
        console.error("Delete income error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

module.exports = {
    addIncome,
    getAllIncome,
    updateIncome,
    deleteIncome
};
