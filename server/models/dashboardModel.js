const db = require("../config/db");

async function getSummary(user_id) {

    const [[income]] = await db.execute(
        `SELECT IFNULL(SUM(amount),0) AS totalIncome
         FROM income
         WHERE user_id=?`,
        [user_id]
    );

    const [[expense]] = await db.execute(
        `SELECT IFNULL(SUM(amount),0) AS totalExpense
         FROM expense
         WHERE user_id=?`,
        [user_id]
    );

    return {
        totalIncome: Number(income.totalIncome),
        totalExpense: Number(expense.totalExpense),
        balance: Number(income.totalIncome) - Number(expense.totalExpense)
    };
}

module.exports = {
    getSummary
};