const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const db = require("../config/db");

// In-memory store simulating MySQL tables & views for isolated HTTP testing
const store = {
    users: [],
    income: [],
    expense: [],
    budgets: [],
    savings_goals: [],
    audit_logs: [],
    nextUserId: 1,
    nextIncomeId: 1,
    nextExpenseId: 1,
    nextBudgetId: 1,
    nextGoalId: 1,
    nextAuditId: 1
};

function assertNoUndefinedParams(params) {
    for (const p of params) {
        if (p === undefined) {
            throw new Error("Bind parameters must not contain undefined.");
        }
    }
}

function matchesMonth(dateStr, monthStart) {
    if (!monthStart) return true;
    return String(dateStr).slice(0, 7) === String(monthStart).slice(0, 7);
}

db.query = async (sql) => {
    if (sql.includes("SELECT 1 + 1")) {
        return [[{ result: 2 }]];
    }
    return [[]];
};

db.execute = async (sql, params = []) => {
    assertNoUndefinedParams(params);
    const normalized = sql.replace(/\s+/g, " ").trim();

    if (normalized.startsWith("INSERT INTO users")) {
        const [full_name, email, password] = params;
        const user = { user_id: store.nextUserId++, full_name, email, password };
        store.users.push(user);
        return [{ insertId: user.user_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT * FROM users WHERE email = ?")) {
        const [email] = params;
        return [store.users.filter((u) => u.email === email)];
    }

    if (normalized.startsWith("SELECT COUNT(*) AS cnt FROM income")) {
        const [user_id] = params;
        return [[{ cnt: store.income.filter((r) => r.user_id === user_id).length }]];
    }

    if (normalized.startsWith("INSERT INTO income")) {
        const [user_id, source, amount, income_date, notes] = params;
        const row = {
            income_id: store.nextIncomeId++,
            user_id,
            source,
            amount,
            income_date,
            notes
        };
        store.income.push(row);
        return [{ insertId: row.income_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT * FROM income WHERE user_id = ?")) {
        const user_id = params[0];
        let rows = store.income.filter((r) => r.user_id === user_id);
        if (normalized.includes("income_date >=")) {
            rows = rows.filter((r) => matchesMonth(r.income_date, params[1]));
        }
        if (normalized.includes("LIKE ?")) {
            const term = params[params.length - 1].replaceAll("%", "").toLowerCase();
            rows = rows.filter(
                (r) =>
                    r.source.toLowerCase().includes(term) ||
                    String(r.notes || "").toLowerCase().includes(term)
            );
        }
        if (normalized.includes("ORDER BY amount DESC")) {
            rows = [...rows].sort((a, b) => Number(b.amount) - Number(a.amount));
        }
        return [rows];
    }

    if (normalized.startsWith("UPDATE income SET")) {
        const [source, amount, income_date, notes, income_id, user_id] = params;
        const row = store.income.find(
            (r) => r.income_id === Number(income_id) && r.user_id === user_id
        );
        if (!row) return [{ affectedRows: 0 }];
        Object.assign(row, { source, amount, income_date, notes });
        return [{ affectedRows: 1 }];
    }

    if (normalized.startsWith("DELETE FROM income WHERE income_id = ?")) {
        const [income_id, user_id] = params;
        if (String(income_id) === "trigger-db-error") {
            throw new Error("Simulated DB failure");
        }
        const before = store.income.length;
        store.income = store.income.filter(
            (r) => !(r.income_id === Number(income_id) && r.user_id === user_id)
        );
        return [{ affectedRows: before - store.income.length }];
    }

    if (normalized.startsWith("INSERT INTO expense")) {
        const [user_id, category, amount, expense_date, notes] = params;
        const row = {
            expense_id: store.nextExpenseId++,
            user_id,
            category,
            amount,
            expense_date,
            notes
        };
        store.expense.push(row);
        return [{ insertId: row.expense_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT * FROM expense WHERE user_id = ?")) {
        const user_id = params[0];
        let rows = store.expense.filter((r) => r.user_id === user_id);
        if (normalized.includes("expense_date >=")) {
            rows = rows.filter((r) => matchesMonth(r.expense_date, params[1]));
        }
        if (normalized.includes("LIKE ?")) {
            const term = params[params.length - 1].replaceAll("%", "").toLowerCase();
            rows = rows.filter(
                (r) =>
                    r.category.toLowerCase().includes(term) ||
                    String(r.notes || "").toLowerCase().includes(term)
            );
        }
        return [rows];
    }

    if (normalized.startsWith("UPDATE expense SET")) {
        const [category, amount, expense_date, notes, expense_id, user_id] = params;
        const row = store.expense.find(
            (r) => r.expense_id === Number(expense_id) && r.user_id === user_id
        );
        if (!row) return [{ affectedRows: 0 }];
        Object.assign(row, { category, amount, expense_date, notes });
        return [{ affectedRows: 1 }];
    }

    if (normalized.startsWith("DELETE FROM expense WHERE expense_id = ?")) {
        const [expense_id, user_id] = params;
        const before = store.expense.length;
        store.expense = store.expense.filter(
            (r) => !(r.expense_id === Number(expense_id) && r.user_id === user_id)
        );
        return [{ affectedRows: before - store.expense.length }];
    }

    if (normalized.startsWith("INSERT INTO budgets")) {
        const [user_id, category, monthly_limit] = params;
        const existing = store.budgets.find(
            (b) => b.user_id === user_id && b.category === category
        );
        if (existing) {
            existing.monthly_limit = monthly_limit;
            return [{ insertId: existing.budget_id, affectedRows: 2 }];
        }
        const row = {
            budget_id: store.nextBudgetId++,
            user_id,
            category,
            monthly_limit
        };
        store.budgets.push(row);
        return [{ insertId: row.budget_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT budget_id, category, monthly_limit FROM budgets")) {
        const [user_id] = params;
        return [store.budgets.filter((b) => b.user_id === user_id)];
    }

    if (normalized.startsWith("DELETE FROM budgets WHERE budget_id = ?")) {
        const [budget_id, user_id] = params;
        const before = store.budgets.length;
        store.budgets = store.budgets.filter(
            (b) => !(b.budget_id === Number(budget_id) && b.user_id === user_id)
        );
        return [{ affectedRows: before - store.budgets.length }];
    }

    if (normalized.startsWith("INSERT INTO savings_goals")) {
        const [user_id, goal_name, target_amount, target_date_or_saved] = params;
        const hasExplicitSaved = params.length === 6;
        const row = {
            goal_id: store.nextGoalId++,
            user_id,
            goal_name,
            target_amount,
            saved_amount: hasExplicitSaved ? params[3] : 0,
            target_date: hasExplicitSaved ? params[4] : target_date_or_saved,
            status: hasExplicitSaved ? params[5] : "Active",
            created_at: "2026-12-03"
        };
        store.savings_goals.push(row);
        return [{ insertId: row.goal_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT goal_id, goal_name, target_amount, saved_amount, target_date, status, created_at FROM savings_goals")) {
        const [user_id] = params;
        return [store.savings_goals.filter((g) => g.user_id === user_id)];
    }

    if (normalized.startsWith("SELECT goal_id, goal_name, target_amount, saved_amount FROM savings_goals WHERE goal_id = ?")) {
        const [goal_id, user_id] = params;
        return [
            store.savings_goals.filter(
                (g) => g.goal_id === Number(goal_id) && g.user_id === user_id
            )
        ];
    }

    if (normalized.startsWith("UPDATE savings_goals SET saved_amount = ?, status = ?")) {
        const [saved_amount, status, goal_id, user_id] = params;
        const goal = store.savings_goals.find(
            (g) => g.goal_id === Number(goal_id) && g.user_id === user_id
        );
        if (!goal) return [{ affectedRows: 0 }];
        goal.saved_amount = saved_amount;
        goal.status = status;
        return [{ affectedRows: 1 }];
    }

    if (normalized.startsWith("DELETE FROM savings_goals WHERE goal_id = ?")) {
        const [goal_id, user_id] = params;
        const before = store.savings_goals.length;
        store.savings_goals = store.savings_goals.filter(
            (g) => !(g.goal_id === Number(goal_id) && g.user_id === user_id)
        );
        return [{ affectedRows: before - store.savings_goals.length }];
    }

    if (normalized.startsWith("INSERT INTO transaction_audit_log")) {
        const hasFiveParams = params.length === 5;
        const row = {
            log_id: store.nextAuditId++,
            user_id: params[0],
            action_type: hasFiveParams ? params[1] : "INSERT",
            entity_name: hasFiveParams ? params[2] : "users",
            record_id: hasFiveParams ? params[3] : params[1],
            details: hasFiveParams ? params[4] : "Demo init",
            created_at: "2026-12-03 12:00:00"
        };
        store.audit_logs.push(row);
        return [{ insertId: row.log_id, affectedRows: 1 }];
    }

    if (normalized.startsWith("SELECT log_id, action_type, entity_name")) {
        const [user_id] = params;
        return [store.audit_logs.filter((l) => l.user_id === user_id).reverse()];
    }

    if (normalized.includes("FROM v_user_financial_summary")) {
        const [user_id] = params;
        const total_income = store.income
            .filter((r) => r.user_id === user_id)
            .reduce((s, r) => s + Number(r.amount), 0);
        const total_expense = store.expense
            .filter((r) => r.user_id === user_id)
            .reduce((s, r) => s + Number(r.amount), 0);
        const total_saved = store.savings_goals
            .filter((g) => g.user_id === user_id)
            .reduce((s, g) => s + Number(g.saved_amount), 0);
        return [[{
            total_income,
            total_expense,
            net_balance: total_income - total_expense,
            total_saved
        }]];
    }

    if (normalized.includes("DATE_FORMAT(income_date")) {
        const [user_id] = params;
        const grouped = new Map();
        for (const r of store.income) {
            if (r.user_id === user_id) {
                const k = String(r.income_date).slice(0, 7);
                grouped.set(k, (grouped.get(k) || 0) + Number(r.amount));
            }
        }
        return [[...grouped.entries()].map(([monthKey, total]) => ({ monthKey, total }))];
    }

    if (normalized.includes("DATE_FORMAT(expense_date")) {
        const [user_id] = params;
        const grouped = new Map();
        for (const r of store.expense) {
            if (r.user_id === user_id) {
                const k = String(r.expense_date).slice(0, 7);
                grouped.set(k, (grouped.get(k) || 0) + Number(r.amount));
            }
        }
        return [[...grouped.entries()].map(([monthKey, total]) => ({ monthKey, total }))];
    }

    if (normalized.includes("SUM(amount)") && normalized.includes("FROM income")) {
        const [user_id, monthStart] = params;
        const totalIncome = store.income
            .filter((r) => r.user_id === user_id && matchesMonth(r.income_date, monthStart))
            .reduce((sum, r) => sum + Number(r.amount), 0);
        return [[{ totalIncome }]];
    }

    if (normalized.includes("GROUP BY category") && normalized.includes("FROM expense")) {
        const [user_id, monthStart] = params;
        const grouped = new Map();
        for (const row of store.expense) {
            if (row.user_id === user_id && matchesMonth(row.expense_date, monthStart)) {
                const cur = grouped.get(row.category) || { txCount: 0, total: 0 };
                cur.txCount += 1;
                cur.total += Number(row.amount);
                grouped.set(row.category, cur);
            }
        }
        return [
            [...grouped.entries()].map(([category, val]) => ({
                category,
                txCount: val.txCount,
                total: val.total
            }))
        ];
    }

    if (normalized.includes("SUM(amount)") && normalized.includes("FROM expense")) {
        const [user_id, monthStart] = params;
        const totalExpense = store.expense
            .filter((r) => r.user_id === user_id && matchesMonth(r.expense_date, monthStart))
            .reduce((sum, r) => sum + Number(r.amount), 0);
        return [[{ totalExpense }]];
    }

    if (normalized.includes("FROM budgets b LEFT JOIN expense e")) {
        const [budgetStart, , user_id] = params;
        const rows = store.budgets
            .filter((b) => b.user_id === user_id)
            .map((b) => {
                const spent = store.expense
                    .filter(
                        (e) =>
                            e.user_id === user_id &&
                            e.category === b.category &&
                            matchesMonth(e.expense_date, budgetStart)
                    )
                    .reduce((sum, e) => sum + Number(e.amount), 0);
                return {
                    budget_id: b.budget_id,
                    category: b.category,
                    monthly_limit: b.monthly_limit,
                    spent
                };
            });
        return [rows];
    }

    throw new Error(`Unhandled SQL in test mock: ${normalized}`);
};

db.getConnection = async () => ({
    execute: db.execute,
    query: db.query,
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {}
});

const app = require("../app");

let server;
let baseUrl;
let token;

test.before(async () => {
    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            baseUrl = `http://127.0.0.1:${port}`;
            resolve();
        });
    });
});

test.after(async () => {
    await new Promise((resolve) => server.close(resolve));
});

test("Health and test-db endpoints respond cleanly", async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);

    const dbRes = await fetch(`${baseUrl}/test-db`);
    assert.equal(dbRes.status, 200);
    const dbData = await dbRes.json();
    assert.equal(dbData[0].result, 2);
});

test("Auth registration, duplicate prevention, login, and demo account seeding", async () => {
    const badReg = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: "", email: "", password: "" })
    });
    assert.equal(badReg.status, 400);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            full_name: "Test User",
            email: "test@example.com",
            password: "secret"
        })
    });
    assert.equal(regRes.status, 201);

    const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            full_name: "Test User",
            email: "test@example.com",
            password: "secret"
        })
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "test@example.com",
            password: "secret"
        })
    });
    assert.equal(loginRes.status, 200);
    const loginData = await loginRes.json();
    assert.ok(loginData.token);
    token = loginData.token;

    const demoRes = await fetch(`${baseUrl}/api/auth/demo`, { method: "POST" });
    assert.equal(demoRes.status, 200);
    const demoData = await demoRes.json();
    assert.ok(demoData.token);
    assert.equal(demoData.user.email, "demo@fintrack.app");
});

test("Rejects missing or malformed Bearer tokens with 401", async () => {
    const res1 = await fetch(`${baseUrl}/api/income/all`);
    assert.equal(res1.status, 401);

    const res2 = await fetch(`${baseUrl}/api/income/all`, {
        headers: { Authorization: "Bearer null" }
    });
    assert.equal(res2.status, 401);
});

test("Income CRUD, search, sort, and audit error handling", async () => {
    const addRes = await fetch(`${baseUrl}/api/income/add`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            source: "Salary",
            amount: 50000,
            income_date: "2026-12-01"
        })
    });
    assert.equal(addRes.status, 201);
    const addData = await addRes.json();

    const searchRes = await fetch(`${baseUrl}/api/income/all?search=Sal&sort=amount_desc`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(searchRes.status, 200);
    const rows = await searchRes.json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].source, "Salary");

    const errDelRes = await fetch(`${baseUrl}/api/income/delete/trigger-db-error`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(errDelRes.status, 500);

    const delRes = await fetch(`${baseUrl}/api/income/delete/${addData.income_id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(delRes.status, 200);
});

test("Savings goals ACID contribution, budgets, trend, and audit log", async () => {
    const addGoal = await fetch(`${baseUrl}/api/goals/add`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            goal_name: "Laptop Fund",
            target_amount: 10000,
            target_date: "2027-06-01"
        })
    });
    assert.equal(addGoal.status, 201);
    const goalData = await addGoal.json();

    const contribRes = await fetch(`${baseUrl}/api/goals/contribute/${goalData.goal_id}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: 4000, date: "2026-12-03" })
    });
    assert.equal(contribRes.status, 200);
    const contribJson = await contribRes.json();
    assert.equal(contribJson.saved_amount, 4000);
    assert.equal(contribJson.status, "Active");

    const summaryRes = await fetch(`${baseUrl}/api/dashboard/summary?month=2026-12`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(summaryRes.status, 200);
    const summary = await summaryRes.json();
    assert.equal(summary.totalExpense, 4000);
    assert.equal(summary.totalSaved, 4000);
    assert.ok(summary.monthlyTrend.length >= 1);
    assert.ok(summary.auditLogs.some((l) => l.action_type === "TRANSFER"));
});
