const dashboardModel = require("../models/dashboardModel");

async function getSummary(req, res) {
    try {
        const user_id = req.user.user_id;
        const { month } = req.query;

        const summary = await dashboardModel.getSummary(user_id, month);
        res.json(summary);
    } catch (err) {
        console.error("Dashboard summary error:", err);
        res.status(500).json({
            error: err.message
        });
    }
}

module.exports = {
    getSummary
};
