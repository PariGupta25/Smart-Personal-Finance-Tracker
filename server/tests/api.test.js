const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const db = require("../config/db");

// In-memory store simulating MySQL tables for isolated HTTP integration testing
const store = {
    users: [],
    income: [],
    expense: [],
    nextUserId: 1,
    nextIncomeId: 1,
    nextExpenseId: 1
};

function assertNoUndefinedParams(params) {
    for (const p of params) {
        if (p === undefined) {
            throw new Error("Bind parameters must not contain undefined.");
        }
    }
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
        const [user_id] = params;
        return [store.income.filter((r) => r.user_id === user_id)];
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
        const [user_id] = params;
        return [store.expense.filter((r) => r.user_id === user_id)];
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

    if (normalized.includes("SUM(amount)") && normalized.includes("FROM income")) {
        const [user_id] = params;
        const totalIncome = store.income
            .filter((r) => r.user_id === user_id)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        return [[{ totalIncome }]];
    }

    if (normalized.includes("SUM(amount)") && normalized.includes("FROM expense")) {
        const [user_id] = params;
        const totalExpense = store.expense
            .filter((r) => r.user_id === user_id)
            .reduce((sum, r) => sum + Number(r.amount), 0);
        return [[{ totalExpense }]];
    }

    throw new Error(`Unhandled SQL in test mock: ${normalized}`);
};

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

test("Auth registration, duplicate prevention, and login", async () => {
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
});

test("Rejects missing or malformed Bearer tokens with 401", async () => {
    const res1 = await fetch(`${baseUrl}/api/income/all`);
    assert.equal(res1.status, 401);

    const res2 = await fetch(`${baseUrl}/api/income/all`, {
        headers: { Authorization: "Bearer null" }
    });
    assert.equal(res2.status, 401);
});

test("Income CRUD, validation, and error handling", async () => {
    // Missing fields rejected cleanly
    const badAdd = await fetch(`${baseUrl}/api/income/add`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ source: "", amount: "", income_date: "" })
    });
    assert.equal(badAdd.status, 400);

    // Add without optional notes (must not fail on undefined bind parameter)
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
    assert.equal(addData.income_id, 1);

    // List
    const listRes = await fetch(`${baseUrl}/api/income/all`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(listRes.status, 200);
    const rows = await listRes.json();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].source, "Salary");

    // Update
    const updRes = await fetch(`${baseUrl}/api/income/update/1`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            source: "Bonus",
            amount: 60000,
            income_date: "2026-12-02",
            notes: "Year end"
        })
    });
    assert.equal(updRes.status, 200);

    // Delete DB error returns 500 JSON instead of crashing with alert is not defined
    const errDelRes = await fetch(`${baseUrl}/api/income/delete/trigger-db-error`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(errDelRes.status, 500);
    const errDelData = await errDelRes.json();
    assert.equal(errDelData.error, "Simulated DB failure");

    // Delete valid row
    const delRes = await fetch(`${baseUrl}/api/income/delete/1`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(delRes.status, 200);
});

test("Expense CRUD and Dashboard summary", async () => {
    await fetch(`${baseUrl}/api/income/add`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            source: "Freelance",
            amount: 10000,
            income_date: "2026-12-01"
        })
    });

    const addExp = await fetch(`${baseUrl}/api/expense/add`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            category: "Groceries",
            amount: 2500,
            expense_date: "2026-12-02"
        })
    });
    assert.equal(addExp.status, 201);

    const summaryRes = await fetch(`${baseUrl}/api/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(summaryRes.status, 200);
    const summary = await summaryRes.json();
    assert.deepEqual(summary, {
        totalIncome: 10000,
        totalExpense: 2500,
        balance: 7500
    });
});
