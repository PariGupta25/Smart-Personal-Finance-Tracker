const db = require("../config/db");
const { getRecentAuditLogs } = require("./auditModel");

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

async function getSummary(user_id, month) {
    const incFilter = buildMonthFilter("income_date", month);
    const expFilter = buildMonthFilter("expense_date", month);

    const [[income]] = await db.execute(
        `SELECT IFNULL(SUM(amount), 0) AS totalIncome
         FROM income
         WHERE user_id = ? ${incFilter.clause}`,
        [user_id, ...incFilter.params]
    );

    const [[expense]] = await db.execute(
        `SELECT IFNULL(SUM(amount), 0) AS totalExpense
         FROM expense
         WHERE user_id = ? ${expFilter.clause}`,
        [user_id, ...expFilter.params]
    );

    const [categoryRows] = await db.execute(
        `SELECT category, COUNT(*) AS txCount, IFNULL(SUM(amount), 0) AS total
         FROM expense
         WHERE user_id = ? ${expFilter.clause}
         GROUP BY category
         ORDER BY total DESC`,
        [user_id, ...expFilter.params]
    );

    const budgetMonth = month && /^\d{4}-\d{2}$/.test(month)
        ? month
        : new Date().toISOString().slice(0, 7);
    const budgetStart = `${budgetMonth}-01`;

    const [budgetRows] = await db.execute(
        `SELECT
            b.budget_id,
            b.category,
            b.monthly_limit,
            IFNULL(SUM(e.amount), 0) AS spent
         FROM budgets b
         LEFT JOIN expense e
           ON e.user_id = b.user_id
          AND e.category = b.category
          AND e.expense_date >= ?
          AND e.expense_date < DATE_ADD(?, INTERVAL 1 MONTH)
         WHERE b.user_id = ?
         GROUP BY b.budget_id, b.category, b.monthly_limit
         ORDER BY b.category ASC`,
        [budgetStart, budgetStart, user_id]
    );

    // 6-month trend using SQL DATE_FORMAT + GROUP BY
    const [incTrendRows] = await db.execute(
        `SELECT DATE_FORMAT(income_date, '%Y-%m') AS monthKey, IFNULL(SUM(amount), 0) AS total
         FROM income
         WHERE user_id = ?
         GROUP BY DATE_FORMAT(income_date, '%Y-%m')
         ORDER BY monthKey DESC
         LIMIT 6`,
        [user_id]
    );

    const [expTrendRows] = await db.execute(
        `SELECT DATE_FORMAT(expense_date, '%Y-%m') AS monthKey, IFNULL(SUM(amount), 0) AS total
         FROM expense
         WHERE user_id = ?
         GROUP BY DATE_FORMAT(expense_date, '%Y-%m')
         ORDER BY monthKey DESC
         LIMIT 6`,
        [user_id]
    );

    const trendMap = new Map();
    for (const row of incTrendRows) {
        trendMap.set(row.monthKey, { month: row.monthKey, income: Number(row.total), expense: 0 });
    }
    for (const row of expTrendRows) {
        const entry = trendMap.get(row.monthKey) || { month: row.monthKey, income: 0, expense: 0 };
        entry.expense = Number(row.total);
        trendMap.set(row.monthKey, entry);
    }
    const monthlyTrend = [...trendMap.values()]
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-6);

    // Query SQL View for overall lifetime totals & savings
    const [viewRows] = await db.execute(
        `SELECT total_income, total_expense, net_balance, total_saved
         FROM v_user_financial_summary
         WHERE user_id = ?`,
        [user_id]
    );

    const auditLogs = await getRecentAuditLogs(user_id, 10);

    const totalIncome = Number(income.totalIncome);
    const totalExpense = Number(expense.totalExpense);

    return {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
        totalSaved: Number(viewRows[0]?.total_saved || 0),
        categoryBreakdown: categoryRows.map((row) => ({
            category: row.category,
            txCount: Number(row.txCount || 0),
            total: Number(row.total)
        })),
        budgetStatus: budgetRows.map((row) => ({
            budget_id: row.budget_id,
            category: row.category,
            monthly_limit: Number(row.monthly_limit),
            spent: Number(row.spent)
        })),
        monthlyTrend,
        auditLogs
    };
}

module.exports = {
    getSummary
};
