const db = require("../config/db");

function buildMonthFilter(column, month) {
    if (month && /^\d{4}-\d{2}$/.test(month)) {
        const startDate = `${month}-01`;
        return {
            clause: `AND ${column} >= ? AND ${column} < DATE_ADD(?, INTERVAL 1 MONTH)`,
            params: [startDate, startDate]
        };
    }
    return { clause: "", params: [] };
}

async function addExpense(user_id, category, amount, expense_date, notes) {
    const sql = `
        INSERT INTO expense
        (user_id, category, amount, expense_date, notes)
        VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await db.execute(sql, [
        user_id,
        category,
        amount,
        expense_date,
        notes
    ]);

    return result;
}

async function getAllExpenses(user_id, month) {
    const { clause, params } = buildMonthFilter("expense_date", month);
    const sql = `
        SELECT *
        FROM expense
        WHERE user_id = ? ${clause}
        ORDER BY expense_date DESC, expense_id DESC
    `;

    const [rows] = await db.execute(sql, [user_id, ...params]);
    return rows;
}

async function updateExpense(expense_id, user_id, category, amount, expense_date, notes) {
    const sql = `
        UPDATE expense
        SET category = ?,
            amount = ?,
            expense_date = ?,
            notes = ?
        WHERE expense_id = ?
        AND user_id = ?
    `;

    const [result] = await db.execute(sql, [
        category,
        amount,
        expense_date,
        notes,
        expense_id,
        user_id
    ]);

    return result;
}

async function deleteExpense(expense_id, user_id) {
    const sql = `
        DELETE FROM expense
        WHERE expense_id = ?
        AND user_id = ?
    `;

    const [result] = await db.execute(sql, [expense_id, user_id]);
    return result;
}

module.exports = {
    addExpense,
    getAllExpenses,
    updateExpense,
    deleteExpense
};
