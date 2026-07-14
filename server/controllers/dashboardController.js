const dashboardModel = require("../models/dashboardModel");

async function getSummary(req, res) {

    try {

        const user_id = req.user.user_id;

        const summary = await dashboardModel.getSummary(user_id);

        res.json(summary);

    }

    catch(err){

        res.status(500).json({
            error: err.message
        });

    }

}

module.exports = {
    getSummary
};