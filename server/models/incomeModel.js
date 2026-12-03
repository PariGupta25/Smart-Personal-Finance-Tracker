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

async function addIncome(user_id, source, amount, income_date, notes) {
    const sql = `
        INSERT INTO income
        (user_id, source, amount, income_date, notes)
        VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await db.execute(sql, [
        user_id,
        source,
        amount,
        income_date,
        notes
    ]);

    return result;
}

async function getAllIncome(user_id, month) {
    const { clause, params } = buildMonthFilter("income_date", month);
    const sql = `
        SELECT *
        FROM income
        WHERE user_id = ? ${clause}
        ORDER BY income_date DESC, income_id DESC
    `;

    const [rows] = await db.execute(sql, [user_id, ...params]);
    return rows;
}

async function updateIncome(income_id, user_id, source, amount, income_date, notes) {
    const sql = `
        UPDATE income
        SET source = ?,
            amount = ?,
            income_date = ?,
            notes = ?
        WHERE income_id = ?
        AND user_id = ?
    `;

    const [result] = await db.execute(sql, [
        source,
        amount,
        income_date,
        notes,
        income_id,
        user_id
    ]);

    return result;
}

async function deleteIncome(income_id, user_id) {
    const sql = `
        DELETE FROM income
        WHERE income_id = ?
        AND user_id = ?
    `;

    const [result] = await db.execute(sql, [income_id, user_id]);
    return result;
}

module.exports = {
    addIncome,
    getAllIncome,
    updateIncome,
    deleteIncome
};
