const db = require("../config/db");

async function upsertBudget(user_id, category, monthly_limit) {
    const sql = `
        INSERT INTO budgets (user_id, category, monthly_limit)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE monthly_limit = VALUES(monthly_limit)
    `;

    const [result] = await db.execute(sql, [user_id, category, monthly_limit]);
    return result;
}

async function getAllBudgets(user_id) {
    const sql = `
        SELECT budget_id, category, monthly_limit
        FROM budgets
        WHERE user_id = ?
        ORDER BY category ASC
    `;

    const [rows] = await db.execute(sql, [user_id]);
    return rows;
}

async function deleteBudget(budget_id, user_id) {
    const sql = `
        DELETE FROM budgets
        WHERE budget_id = ?
        AND user_id = ?
    `;

    const [result] = await db.execute(sql, [budget_id, user_id]);
    return result;
}

module.exports = {
    upsertBudget,
    getAllBudgets,
    deleteBudget
};
