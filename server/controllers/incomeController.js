const incomeModel = require("../models/incomeModel");

async function addIncome(req, res) {
    try {
        const user_id = req.user.user_id;

        const {
            source,
            amount,
            income_date,
            notes
        } = req.body;

        await incomeModel.addIncome(
            user_id,
            source,
            amount,
            income_date,
            notes
        );

        res.status(201).json({
            message: "Income added successfully"
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
}

async function getAllIncome(req, res) {

    try {

        const user_id = req.user.user_id;

        const income = await incomeModel.getAllIncome(user_id);

        res.status(200).json(income);

    }

    catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

}
async function updateIncome(req, res) {

    try {

        const user_id = req.user.user_id;
        const income_id = req.params.id;

        const {
            source,
            amount,
            income_date,
            notes
        } = req.body;

        const result = await incomeModel.updateIncome(
            income_id,
            user_id,
            source,
            amount,
            income_date,
            notes
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income not found"
            });
        }

        res.json({
            message: "Income updated successfully"
        });

    }

    catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

};
async function deleteIncome(req, res) {

    try {

        const user_id = req.user.user_id;
        const income_id = req.params.id;

        const result = await incomeModel.deleteIncome(
            income_id,
            user_id
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Income not found"
            });
        }

        res.json({
            message: "Income deleted successfully"
        });

    }
     catch (err) {
    console.log("FULL ERROR:", err);

    if (err.response) {
        console.log("Status:", err.response.status);
        console.log("Data:", err.response.data);
        alert(JSON.stringify(err.response.data));
    } else {
        alert(err.message);
    }
}
}
module.exports = {
    addIncome,
    getAllIncome,
    updateIncome,
    deleteIncome
};