import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import SummaryCard from "../components/SummaryCard";
import api from "../services/api";
import Charts from "../components/Charts";
import "../styles/Dashboard.css";

function formatDate(value) {
  if (!value) return "";
  return String(value).substring(0, 10);
}

function Dashboard() {
  const [income, setIncome] = useState([]);
  const [expense, setExpense] = useState([]);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadDashboardData() {
      try {
        const [incomeRes, expenseRes] = await Promise.all([
          api.get("/income/all"),
          api.get("/expense/all"),
        ]);

        if (active) {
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
  }, []);

  const totalIncome = income.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const totalExpense = expense.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  const balance = totalIncome - totalExpense;

  return (
    <>
      <Sidebar />

      <div className="dashboard-container">
        <h1 className="dashboard-title">Dashboard</h1>

        {errorMessage && (
          <div
            style={{
              padding: "10px 14px",
              marginBottom: "20px",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "6px",
            }}
          >
            {errorMessage}
          </div>
        )}

        <div className="cards">
          <SummaryCard
            title="Total Income"
            amount={totalIncome}
            color="green"
          />

          <SummaryCard
            title="Total Expense"
            amount={totalExpense}
            color="red"
          />

          <SummaryCard title="Balance" amount={balance} color="blue" />
        </div>

        <h2>Recent Income</h2>

        <table>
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
                  <td>{item.source}</td>
                  <td>₹ {item.amount}</td>
                  <td>{formatDate(item.income_date)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <h2>Recent Expenses</h2>

        <table>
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
                  <td>{item.category}</td>
                  <td>₹ {item.amount}</td>
                  <td>{formatDate(item.expense_date)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <Charts totalIncome={totalIncome} totalExpense={totalExpense} />
      </div>
    </>
  );
}

export default Dashboard;
