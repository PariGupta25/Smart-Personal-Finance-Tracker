import { useCallback, useEffect, useId, useState } from "react";
import Sidebar from "../components/Sidebar";
import SummaryCard from "../components/SummaryCard";
import Charts from "../components/Charts";
import PieChart from "../components/PieChart";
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
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    categoryBreakdown: [],
    budgetStatus: [],
  });
  const [budgetForm, setBudgetForm] = useState({
    category: "",
    monthly_limit: "",
  });
  const [budgetMessage, setBudgetMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const monthInputId = useId();
  const budgetCategoryId = useId();
  const budgetLimitId = useId();
  const budgetDatalistId = useId();
  const user = getStoredUser();

  const refreshDashboard = useCallback(async (selectedMonth = month) => {
    try {
      const query = selectedMonth
        ? `?month=${encodeURIComponent(selectedMonth)}`
        : "";
      const [summaryRes, incomeRes, expenseRes] = await Promise.all([
        api.get(`/dashboard/summary${query}`),
        api.get(`/income/all${query}`),
        api.get(`/expense/all${query}`),
      ]);

      setSummary(summaryRes.data);
      setIncome(Array.isArray(incomeRes.data) ? incomeRes.data : []);
      setExpense(Array.isArray(expenseRes.data) ? expenseRes.data : []);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to load dashboard data."
      );
    }
  }, [month]);

  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      try {
        const query = month ? `?month=${encodeURIComponent(month)}` : "";
        const [summaryRes, incomeRes, expenseRes] = await Promise.all([
          api.get(`/dashboard/summary${query}`),
          api.get(`/income/all${query}`),
          api.get(`/expense/all${query}`),
        ]);

        if (active) {
          setSummary(summaryRes.data);
          setIncome(Array.isArray(incomeRes.data) ? incomeRes.data : []);
          setExpense(Array.isArray(expenseRes.data) ? expenseRes.data : []);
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

  async function handleDeleteBudget(id) {
    setBudgetMessage(null);
    setErrorMessage(null);

    try {
      await api.delete(`/budgets/delete/${id}`);
      await refreshDashboard(month);
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Failed to delete budget."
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
              {user?.full_name ? `Welcome back, ${user.full_name}` : "Dashboard"}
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
        </div>

        <div className="charts-grid">
          <Charts
            totalIncome={summary.totalIncome}
            totalExpense={summary.totalExpense}
          />
          <PieChart categoryBreakdown={summary.categoryBreakdown} />
        </div>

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
                        onClick={() => handleDeleteBudget(b.budget_id)}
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
              No budgets set yet. Set a monthly category limit above to track spending.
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
      </main>
    </div>
  );
}

export default Dashboard;
