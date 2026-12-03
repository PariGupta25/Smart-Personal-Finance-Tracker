const db = require("../config/db");

async function logAudit(executor, user_id, action_type, entity_name, record_id, details) {
    const sql = `
        INSERT INTO transaction_audit_log
        (user_id, action_type, entity_name, record_id, details)
        VALUES (?, ?, ?, ?, ?)
    `;

    await executor.execute(sql, [
        user_id,
        action_type,
        entity_name,
        record_id,
        String(details).slice(0, 255)
    ]);
}

async function getRecentAuditLogs(user_id, limit = 12) {
    const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50);
    const sql = `
        SELECT log_id, action_type, entity_name, record_id, details, created_at
        FROM transaction_audit_log
        WHERE user_id = ?
        ORDER BY created_at DESC, log_id DESC
        LIMIT ${safeLimit}
    `;

    const [rows] = await db.execute(sql, [user_id]);
    return rows;
}

module.exports = {
    logAudit,
    getRecentAuditLogs
};
