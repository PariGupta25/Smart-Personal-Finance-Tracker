const db = require("../config/db");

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

async function getAllIncome(user_id) {

    const sql = `
        SELECT *
        FROM income
        WHERE user_id = ?
        ORDER BY income_date DESC
    `;

    const [rows] = await db.execute(sql, [user_id]);

    return rows;
}

async function updateIncome(
    income_id,
    user_id,
    source,
    amount,
    income_date,
    notes
) {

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

    const [result] = await db.execute(sql, [
        income_id,
        user_id
    ]);

    return result;
}

module.exports = {
    addIncome,
    getAllIncome,
    updateIncome,
    deleteIncome
};
