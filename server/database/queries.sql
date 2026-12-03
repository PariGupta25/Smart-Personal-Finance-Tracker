-- =====================================================================
-- Smart Personal Finance Tracker — Core Analytical & Transactional SQL
-- Demonstrates: JOINS, GROUP BY, HAVING, Views, Subqueries, Indexing,
--               and ACID Transactions (MySQL 8 / TiDB Compatible)
-- =====================================================================

-- 1. Sargable Month-Range Filtering (uses composite index idx_expense_user_date)
SELECT expense_id, category, amount, expense_date, notes
FROM expense
WHERE user_id = 1
  AND expense_date >= '2026-12-01'
  AND expense_date < DATE_ADD('2026-12-01', INTERVAL 1 MONTH)
ORDER BY expense_date DESC;

-- 2. Category-Wise Spending Breakdown with Aggregation (GROUP BY + HAVING)
SELECT
    category,
    COUNT(*) AS total_transactions,
    SUM(amount) AS total_spent,
    ROUND(AVG(amount), 2) AS avg_transaction
FROM expense
WHERE user_id = 1
GROUP BY category
HAVING SUM(amount) > 1000
ORDER BY total_spent DESC;

-- 3. Budget vs Actual Monthly Spending Comparison (LEFT JOIN + GROUP BY)
SELECT
    b.budget_id,
    b.category,
    b.monthly_limit,
    IFNULL(SUM(e.amount), 0) AS spent,
    b.monthly_limit - IFNULL(SUM(e.amount), 0) AS remaining_budget
FROM budgets b
LEFT JOIN expense e
  ON e.user_id = b.user_id
 AND e.category = b.category
 AND e.expense_date >= '2026-12-01'
 AND e.expense_date < DATE_ADD('2026-12-01', INTERVAL 1 MONTH)
WHERE b.user_id = 1
GROUP BY b.budget_id, b.category, b.monthly_limit
ORDER BY b.category ASC;

-- 4. Monthly Cash-Flow Trend (GROUP BY DATE_FORMAT)
SELECT
    DATE_FORMAT(income_date, '%Y-%m') AS month_key,
    SUM(amount) AS monthly_income
FROM income
WHERE user_id = 1
GROUP BY DATE_FORMAT(income_date, '%Y-%m')
ORDER BY month_key DESC
LIMIT 6;

-- 5. Querying Pre-Defined SQL Views
SELECT * FROM v_user_financial_summary WHERE user_id = 1;
SELECT * FROM v_category_spending WHERE user_id = 1 ORDER BY total_spent DESC;

-- 6. ACID Transaction: Atomic Savings Goal Contribution + Expense + Audit Log
START TRANSACTION;

SELECT goal_id, saved_amount, target_amount
FROM savings_goals
WHERE goal_id = 1 AND user_id = 1
FOR UPDATE;

UPDATE savings_goals
SET saved_amount = saved_amount + 2000,
    status = CASE WHEN saved_amount + 2000 >= target_amount THEN 'Completed' ELSE 'Active' END
WHERE goal_id = 1 AND user_id = 1;

INSERT INTO expense (user_id, category, amount, expense_date, notes)
VALUES (1, 'Savings Goal', 2000, '2026-12-03', 'Contribution to Emergency Fund');

INSERT INTO transaction_audit_log (user_id, action_type, entity_name, record_id, details)
VALUES (1, 'TRANSFER', 'savings_goals', 1, 'Contributed 2000 via ACID transaction');

COMMIT;

-- 7. Query Execution Plan Verification (Index Usage Check)
EXPLAIN
SELECT *
FROM expense
WHERE user_id = 1
  AND expense_date >= '2026-12-01'
  AND expense_date < DATE_ADD('2026-12-01', INTERVAL 1 MONTH);
