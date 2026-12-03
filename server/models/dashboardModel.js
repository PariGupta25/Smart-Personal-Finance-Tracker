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
        `SELECT category, IFNULL(SUM(amount), 0) AS total
         FROM expense
         WHERE user_id = ? ${expFilter.clause}
         GROUP BY category
         ORDER BY total DESC`,
        [user_id, ...expFilter.params]
    );

    // Budget comparison uses selected month or current calendar month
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

    const totalIncome = Number(income.totalIncome);
    const totalExpense = Number(expense.totalExpense);

    return {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
        categoryBreakdown: categoryRows.map((row) => ({
            category: row.category,
            total: Number(row.total)
        })),
        budgetStatus: budgetRows.map((row) => ({
            budget_id: row.budget_id,
            category: row.category,
            monthly_limit: Number(row.monthly_limit),
            spent: Number(row.spent)
        }))
    };
}

module.exports = {
    getSummary
};
