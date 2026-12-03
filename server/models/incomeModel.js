const db = require("../config/db");
const { logAudit } = require("./auditModel");

const SORT_MAP = {
    date_desc: "income_date DESC, income_id DESC",
    date_asc: "income_date ASC, income_id ASC",
    amount_desc: "amount DESC, income_date DESC",
    amount_asc: "amount ASC, income_date ASC"
};

function buildFilters(month, search) {
    const clauses = [];
    const params = [];

    if (month && /^\d{4}-\d{2}$/.test(month)) {
        const startDate = `${month}-01`;
        clauses.push("AND income_date >= ? AND income_date < DATE_ADD(?, INTERVAL 1 MONTH)");
        params.push(startDate, startDate);
    }

    if (search && search.trim()) {
        const pattern = `%${search.trim()}%`;
        clauses.push("AND (source LIKE ? OR notes LIKE ?)");
        params.push(pattern, pattern);
    }

    return {
        clause: clauses.join(" "),
        params
    };
}

async function addIncome(user_id, source, amount, income_date, notes) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `INSERT INTO income (user_id, source, amount, income_date, notes)
             VALUES (?, ?, ?, ?, ?)`,
            [user_id, source, amount, income_date, notes]
        );

        await logAudit(
            conn,
            user_id,
            "INSERT",
            "income",
            result.insertId,
            `Added income "${source}" (${amount})`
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

async function getAllIncome(user_id, month, search, sort) {
    const { clause, params } = buildFilters(month, search);
    const orderBy = SORT_MAP[sort] || SORT_MAP.date_desc;

    const sql = `
        SELECT *
        FROM income
        WHERE user_id = ? ${clause}
        ORDER BY ${orderBy}
    `;

    const [rows] = await db.execute(sql, [user_id, ...params]);
    return rows;
}

async function updateIncome(income_id, user_id, source, amount, income_date, notes) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `UPDATE income
             SET source = ?, amount = ?, income_date = ?, notes = ?
             WHERE income_id = ? AND user_id = ?`,
            [source, amount, income_date, notes, income_id, user_id]
        );

        if (result.affectedRows > 0) {
            await logAudit(
                conn,
                user_id,
                "UPDATE",
                "income",
                Number(income_id),
                `Updated income #${income_id} ("${source}": ${amount})`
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

async function deleteIncome(income_id, user_id) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `DELETE FROM income WHERE income_id = ? AND user_id = ?`,
            [income_id, user_id]
        );

        if (result.affectedRows > 0) {
            await logAudit(
                conn,
                user_id,
                "DELETE",
                "income",
                Number(income_id),
                `Deleted income #${income_id}`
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
    addIncome,
    getAllIncome,
    updateIncome,
    deleteIncome
};
