const db = require("../config/db");
const { logAudit } = require("./auditModel");

async function createGoal(user_id, goal_name, target_amount, target_date) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `INSERT INTO savings_goals (user_id, goal_name, target_amount, target_date)
             VALUES (?, ?, ?, ?)`,
            [user_id, goal_name, target_amount, target_date || null]
        );

        await logAudit(
            conn,
            user_id,
            "INSERT",
            "savings_goals",
            result.insertId,
            `Created goal "${goal_name}" (Target: ${target_amount})`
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

async function getAllGoals(user_id) {
    const [rows] = await db.execute(
        `SELECT goal_id, goal_name, target_amount, saved_amount, target_date, status, created_at
         FROM savings_goals
         WHERE user_id = ?
         ORDER BY status ASC, created_at DESC`,
        [user_id]
    );
    return rows;
}

/**
 * Atomically transfers funds toward a savings goal using an ACID transaction:
 * 1. Locks the goal row with FOR UPDATE
 * 2. Updates saved_amount and status ('Completed' if target reached)
 * 3. Logs the contribution as an expense entry
 * 4. Records the atomic TRANSFER in transaction_audit_log
 */
async function contributeToGoal(goal_id, user_id, amount, expense_date) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [rows] = await conn.execute(
            `SELECT goal_id, goal_name, target_amount, saved_amount
             FROM savings_goals
             WHERE goal_id = ? AND user_id = ?
             FOR UPDATE`,
            [goal_id, user_id]
        );

        if (rows.length === 0) {
            await conn.rollback();
            return { notFound: true };
        }

        const goal = rows[0];
        const newSaved = Number(goal.saved_amount) + Number(amount);
        const newStatus = newSaved >= Number(goal.target_amount) ? "Completed" : "Active";

        await conn.execute(
            `UPDATE savings_goals
             SET saved_amount = ?, status = ?
             WHERE goal_id = ? AND user_id = ?`,
            [newSaved, newStatus, goal_id, user_id]
        );

        const [expResult] = await conn.execute(
            `INSERT INTO expense (user_id, category, amount, expense_date, notes)
             VALUES (?, ?, ?, ?, ?)`,
            [
                user_id,
                "Savings Goal",
                amount,
                expense_date,
                `Contribution to "${goal.goal_name}"`
            ]
        );

        await logAudit(
            conn,
            user_id,
            "TRANSFER",
            "savings_goals",
            Number(goal_id),
            `Contributed ${amount} to "${goal.goal_name}" (Expense #${expResult.insertId})`
        );

        await conn.commit();
        return {
            notFound: false,
            goal_name: goal.goal_name,
            saved_amount: newSaved,
            status: newStatus
        };
    } catch (err) {
        await conn.rollback();
        throw err;
    } finally {
        conn.release();
    }
}

async function deleteGoal(goal_id, user_id) {
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [result] = await conn.execute(
            `DELETE FROM savings_goals WHERE goal_id = ? AND user_id = ?`,
            [goal_id, user_id]
        );

        if (result.affectedRows > 0) {
            await logAudit(
                conn,
                user_id,
                "DELETE",
                "savings_goals",
                Number(goal_id),
                `Deleted savings goal #${goal_id}`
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
    createGoal,
    getAllGoals,
    contributeToGoal,
    deleteGoal
};
