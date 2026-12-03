import { useCallback, useEffect, useId, useState } from "react";
import Sidebar from "../components/Sidebar";
import SummaryCard from "../components/SummaryCard";
import Charts from "../components/Charts";
import PieChart from "../components/PieChart";
import TrendChart from "../components/TrendChart";
import api from "../services/api";
import "../styles/Dashboard.css";

const BUDGET_SUGGESTIONS = [
  "Food & Dining",
  "Rent & Housing",
  "Transport",
  "Utilities & Bills",
  "Shopping",
  "Healthcare",
  "Entertainment",
  "Other",
];

function formatDate(value) {
  if (!value) return "";
  return String(value).substring(0, 10);
}

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Dashboard() {
  const [month, setMonth] = useState("");
  const [income, setIncome] = useState([]);
  const [expense, setExpense] = useState([]);
  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    totalSaved: 0,
    categoryBreakdown: [],
    budgetStatus: [],
    monthlyTrend: [],
    auditLogs: [],
  });
  const [budgetForm, setBudgetForm] = useState({
    category: "",
    monthly_limit: "",
  });
  const [goalForm, setGoalForm] = useState({
    goal_name: "",
    target_amount: "",
    target_date: "",
  });
  const [contribAmounts, setContribAmounts] = useState({});
  const [budgetMessage, setBudgetMessage] = useState(null);
  const [goalMessage, setGoalMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const monthInputId = useId();
  const budgetCategoryId = useId();
  const budgetLimitId = useId();
  const budgetDatalistId = useId();
  const goalNameId = useId();
  const goalTargetId = useId();
  const goalDateId = useId();
  const user = getStoredUser();

  const refreshDashboard = useCallback(
    async (selectedMonth = month) => {
      try {
        const query = selectedMonth
          ? `?month=${encodeURIComponent(selectedMonth)}`
          : "";
        const [summaryRes, incomeRes, expenseRes, goalsRes] = await Promise.all([
          api.get(`/dashboard/summary${query}`),
          api.get(`/income/all${query}`),
          api.get(`/expense/all${query}`),
          api.get("/goals/all"),
        ]);

        setSummary(summaryRes.data);
        setIncome(Array.isArray(incomeRes.data) ? incomeRes.data : []);
        setExpense(Array.isArray(expenseRes.data) ? expenseRes.data : []);
        setGoals(Array.isArray(goalsRes.data) ? goalsRes.data : []);
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(
          err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            "Failed to load dashboard data."
        );
      }
    },
    [month]
  );

  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      try {
        const query = month ? `?month=${encodeURIComponent(month)}` : "";
        const [summaryRes, incomeRes, expenseRes, goalsRes] = await Promise.all([
          api.get(`/dashboard/summary${query}`),
          api.get(`/income/all${query}`),
          api.get(`/expense/all${query}`),
          api.get("/goals/all"),
        ]);

        if (active) {
          setSummary(summaryRes.data);
          setIncome(Array.isArray(incomeRes.data) ? incomeRes.data : []);
          setExpense(Array.isArray(expenseRes.data) ? expenseRes.data : []);
          setGoals(Array.isArray(goalsRes.data) ? goalsRes.data : []);
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err?.response?.data?.message ||
              err?.response?.data?.error ||
              err?.message ||
              "Failed to load dashboard data."
          );
        }
      }
    }

    loadDashboardData();

    return () => {
      active = false;
    };
  }, [month]);

  async function handleSaveBudget(e) {
    e.preventDefault();
    setBudgetMessage(null);
    setErrorMessage(null);

    try {
      await api.post("/budgets/set", {
        category: budgetForm.category.trim(),
        monthly_limit: Number(budgetForm.monthly_limit),
      });
      setBudgetForm({ category: "", monthly_limit: "" });
      setBudgetMessage("Monthly budget saved.");
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to save budget."
      );
    }
  }

  async function handleDeleteBudget(b) {
    if (!window.confirm(`Remove budget for "${b.category}"?`)) return;
    setBudgetMessage(null);
    setErrorMessage(null);

    try {
      await api.delete(`/budgets/delete/${b.budget_id}`);
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to delete budget."
      );
    }
  }

  async function handleCreateGoal(e) {
    e.preventDefault();
    setGoalMessage(null);
    setErrorMessage(null);

    try {
      await api.post("/goals/add", {
        goal_name: goalForm.goal_name.trim(),
        target_amount: Number(goalForm.target_amount),
        target_date: goalForm.target_date || null,
      });
      setGoalForm({ goal_name: "", target_amount: "", target_date: "" });
      setGoalMessage("Savings goal created.");
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to create savings goal."
      );
    }
  }

  async function handleContributeGoal(goal) {
    const amount = Number(contribAmounts[goal.goal_id]);
    if (!Number.isFinite(amount) || amount <= 0) {
      setErrorMessage("Enter a positive contribution amount.");
      return;
    }

    setGoalMessage(null);
    setErrorMessage(null);

    try {
      await api.post(`/goals/contribute/${goal.goal_id}`, {
        amount,
        date: new Date().toISOString().slice(0, 10),
      });
      setContribAmounts((prev) => ({ ...prev, [goal.goal_id]: "" }));
      setGoalMessage(
        `Contributed ₹ ${formatCurrency(amount)} to "${goal.goal_name}" via ACID transaction.`
      );
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to record contribution."
      );
    }
  }

  async function handleDeleteGoal(goal) {
    if (!window.confirm(`Delete savings goal "${goal.goal_name}"?`)) return;
    setGoalMessage(null);
    setErrorMessage(null);

    try {
      await api.delete(`/goals/delete/${goal.goal_id}`);
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to delete savings goal."
      );
    }
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="dashboard-container">
        <div className="page-header">
          <div>
            <h1 className="dashboard-title">
              {user?.full_name
                ? `Welcome back, ${user.full_name}`
                : "Dashboard"}
            </h1>
            <p className="page-subtitle">
              Overview for {month || "All Time"}
            </p>
          </div>

          <div className="toolbar">
            <label className="month-filter" htmlFor={monthInputId}>
              <span>Filter Month</span>
              <input
                id={monthInputId}
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              />
            </label>
            {month && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setMonth("")}
              >
                All Time
              </button>
            )}
          </div>
        </div>

        {errorMessage && (
          <div className="banner banner-error" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="cards">
          <SummaryCard
            title="Total Income"
            amount={summary.totalIncome}
            color="#10b981"
          />
          <SummaryCard
            title="Total Expense"
            amount={summary.totalExpense}
            color="#ef4444"
          />
          <SummaryCard
            title="Net Balance"
            amount={summary.balance}
            color="#3b82f6"
          />
          <SummaryCard
            title="Total Saved (Goals)"
            amount={summary.totalSaved}
            color="#8b5cf6"
          />
        </div>

        <div className="charts-grid">
          <Charts
            totalIncome={summary.totalIncome}
            totalExpense={summary.totalExpense}
          />
          <PieChart categoryBreakdown={summary.categoryBreakdown} />
        </div>

        <TrendChart monthlyTrend={summary.monthlyTrend} />

        <section className="section-card">
          <div className="section-header">
            <h2 className="section-title">
              Monthly Category Budgets ({month || new Date().toISOString().slice(0, 7)})
            </h2>
          </div>

          {budgetMessage && (
            <div className="banner banner-success" role="status">
              {budgetMessage}
            </div>
          )}

          <form
            className="transaction-form"
            onSubmit={handleSaveBudget}
            style={{ marginBottom: "20px" }}
          >
            <div className="form-field">
              <label htmlFor={budgetCategoryId}>Category</label>
              <input
                id={budgetCategoryId}
                type="text"
                list={budgetDatalistId}
                placeholder="e.g., Food & Dining"
                value={budgetForm.category}
                onChange={(e) =>
                  setBudgetForm({ ...budgetForm, category: e.target.value })
                }
                required
              />
              <datalist id={budgetDatalistId}>
                {BUDGET_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="form-field">
              <label htmlFor={budgetLimitId}>Monthly Limit (₹)</label>
              <input
                id={budgetLimitId}
                type="number"
                step="0.01"
                min="0.01"
                placeholder="5000"
                value={budgetForm.monthly_limit}
                onChange={(e) =>
                  setBudgetForm({
                    ...budgetForm,
                    monthly_limit: e.target.value,
                  })
                }
                required
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Save Budget
              </button>
            </div>
          </form>

          {summary.budgetStatus?.length > 0 ? (
            <div className="budget-list">
              {summary.budgetStatus.map((b) => {
                const pct =
                  b.monthly_limit > 0
                    ? Math.round((b.spent / b.monthly_limit) * 100)
                    : 0;
                const barColor =
                  pct > 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "#10b981";

                return (
                  <div key={b.budget_id} className="budget-item">
                    <div className="budget-item-top">
                      <div>
                        <strong>{b.category}</strong>{" "}
                        <span style={{ color: "var(--text-muted)" }}>
                          (₹ {formatCurrency(b.spent)} / ₹{" "}
                          {formatCurrency(b.monthly_limit)} — {pct}%)
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => handleDeleteBudget(b)}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="budget-bar-track">
                      <div
                        className="budget-bar-fill"
                        style={{
                          width: `${Math.min(pct, 100)}%`,
                          background: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
              No budgets set yet. Set a monthly category limit above to track
              spending.
            </p>
          )}
        </section>

        <section className="section-card">
          <div className="section-header">
            <h2 className="section-title">Savings Goals (ACID Transactions)</h2>
          </div>

          {goalMessage && (
            <div className="banner banner-success" role="status">
              {goalMessage}
            </div>
          )}

          <form
            className="transaction-form"
            onSubmit={handleCreateGoal}
            style={{ marginBottom: "20px" }}
          >
            <div className="form-field">
              <label htmlFor={goalNameId}>Goal Name</label>
              <input
                id={goalNameId}
                type="text"
                placeholder="e.g., Emergency Fund"
                value={goalForm.goal_name}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, goal_name: e.target.value })
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor={goalTargetId}>Target Amount (₹)</label>
              <input
                id={goalTargetId}
                type="number"
                step="0.01"
                min="0.01"
                placeholder="50000"
                value={goalForm.target_amount}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, target_amount: e.target.value })
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor={goalDateId}>Target Date (optional)</label>
              <input
                id={goalDateId}
                type="date"
                value={goalForm.target_date}
                onChange={(e) =>
                  setGoalForm({ ...goalForm, target_date: e.target.value })
                }
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Add Goal
              </button>
            </div>
          </form>

          {goals.length > 0 ? (
            <div className="budget-list">
              {goals.map((g) => {
                const target = Number(g.target_amount || 0);
                const saved = Number(g.saved_amount || 0);
                const pct = target > 0 ? Math.round((saved / target) * 100) : 0;

                return (
                  <div key={g.goal_id} className="budget-item">
                    <div className="budget-item-top">
                      <div>
                        <strong>{g.goal_name}</strong>{" "}
                        <span style={{ color: "var(--text-muted)" }}>
                          [{g.status}] — ₹ {formatCurrency(saved)} / ₹{" "}
                          {formatCurrency(target)} ({pct}%)
                          {g.target_date ? ` · Due ${formatDate(g.target_date)}` : ""}
                        </span>
                      </div>
                      <div className="toolbar">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="₹ Amount"
                          aria-label={`Contribution amount for ${g.goal_name}`}
                          value={contribAmounts[g.goal_id] || ""}
                          onChange={(e) =>
                            setContribAmounts((prev) => ({
                              ...prev,
                              [g.goal_id]: e.target.value,
                            }))
                          }
                          style={{
                            width: "110px",
                            padding: "6px 8px",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn-success"
                          onClick={() => handleContributeGoal(g)}
                        >
                          Contribute
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => handleDeleteGoal(g)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="budget-bar-track">
                      <div
                        className="budget-bar-fill"
                        style={{
                          width: `${Math.min(pct, 100)}%`,
                          background:
                            g.status === "Completed" ? "#10b981" : "#4f46e5",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
              No savings goals yet. Create one above to track contributions.
            </p>
          )}
        </section>

        <div className="tables-grid">
          <section className="section-card">
            <div className="section-header">
              <h2 className="section-title">Recent Income</h2>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Recent income records"
              className="table-wrapper"
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {income.length === 0 ? (
                    <tr>
                      <td colSpan="3">No income records yet.</td>
                    </tr>
                  ) : (
                    income.slice(0, 5).map((item) => (
                      <tr key={item.income_id}>
                        <td data-label="Source">{item.source}</td>
                        <td data-label="Amount">
                          ₹ {formatCurrency(item.amount)}
                        </td>
                        <td data-label="Date">
                          {formatDate(item.income_date)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="section-card">
            <div className="section-header">
              <h2 className="section-title">Recent Expenses</h2>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Recent expense records"
              className="table-wrapper"
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {expense.length === 0 ? (
                    <tr>
                      <td colSpan="3">No expense records yet.</td>
                    </tr>
                  ) : (
                    expense.slice(0, 5).map((item) => (
                      <tr key={item.expense_id}>
                        <td data-label="Category">{item.category}</td>
                        <td data-label="Amount">
                          ₹ {formatCurrency(item.amount)}
                        </td>
                        <td data-label="Date">
                          {formatDate(item.expense_date)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="section-card">
          <div className="section-header">
            <h2 className="section-title">Recent Database Audit Log</h2>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Database audit log"
            className="table-wrapper"
          >
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Table</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {!summary.auditLogs?.length ? (
                  <tr>
                    <td colSpan="4">No audit events recorded yet.</td>
                  </tr>
                ) : (
                  summary.auditLogs.map((log) => (
                    <tr key={log.log_id}>
                      <td data-label="Action">
                        <strong>{log.action_type}</strong>
                      </td>
                      <td data-label="Table">{log.entity_name}</td>
                      <td data-label="Details">{log.details}</td>
                      <td data-label="Timestamp">{String(log.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
