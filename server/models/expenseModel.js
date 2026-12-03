const db = require("../config/db");
const { logAudit } = require("./auditModel");

const SORT_MAP = {
    date_desc: "expense_date DESC, expense_id DESC",
    date_asc: "expense_date ASC, expense_id ASC",
    amount_desc: "amount DESC, expense_date DESC",
    amount_asc: "amount ASC, expense_date ASC"
};

function buildFilters(month, search) {
    const clauses = [];
    const params = [];

    if (month && /^\d{4}-\d{2}$/.test(month)) {
        const startDate = `${month}-01`;
        clauses.push("AND expense_date >= ? AND expense_date < DATE_ADD(?, INTERVAL 1 MONTH)");
        params.push(startDate, startDate);
    }

    if (search && search.trim()) {
        const pattern = `%${search.trim()}%`;
        clauses.push("AND (category LIKE ? OR notes LIKE ?)");
        params.push(pattern, pattern);
    }

    return {
        clause: clauses.join(" "),
        params
    };
}

async function addExpense(user_id, category, amount, expense_date, notes) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `INSERT INTO expense (user_id, category, amount, expense_date, notes)
             VALUES (?, ?, ?, ?, ?)`,
            [user_id, category, amount, expense_date, notes]
        );

        await logAudit(
            conn,
            user_id,
            "INSERT",
            "expense",
            result.insertId,
            `Added expense "${category}" (${amount})`
        );

        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function getAllExpenses(user_id, month, search, sort) {
    const { clause, params } = buildFilters(month, search);
    const orderBy = SORT_MAP[sort] || SORT_MAP.date_desc;

    const sql = `
        SELECT *
        FROM expense
        WHERE user_id = ? ${clause}
        ORDER BY ${orderBy}
    `;

    const [rows] = await db.execute(sql, [user_id, ...params]);
    return rows;
}

async function updateExpense(expense_id, user_id, category, amount, expense_date, notes) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `UPDATE expense
             SET category = ?, amount = ?, expense_date = ?, notes = ?
             WHERE expense_id = ? AND user_id = ?`,
            [category, amount, expense_date, notes, expense_id, user_id]
        );

        if (result.affectedRows > 0) {
            await logAudit(
                conn,
                user_id,
                "UPDATE",
                "expense",
                Number(expense_id),
                `Updated expense #${expense_id} ("${category}": ${amount})`
            );
        }

        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function deleteExpense(expense_id, user_id) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `DELETE FROM expense WHERE expense_id = ? AND user_id = ?`,
            [expense_id, user_id]
        );

        if (result.affectedRows > 0) {
            await logAudit(
                conn,
                user_id,
                "DELETE",
                "expense",
                Number(expense_id),
                `Deleted expense #${expense_id}`
            );
        }

        await conn.commit();
        return result;
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

module.exports = {
    addExpense,
    getAllExpenses,
    updateExpense,
    deleteExpense
};
