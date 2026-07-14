import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import SummaryCard from "../components/SummaryCard";
import api from "../services/api";
import Charts from "../components/Charts";
import "../styles/Dashboard.css";
import "../styles/Auth.css";

function Dashboard() {

    const [income, setIncome] = useState([]);
    const [expense, setExpense] = useState([]);

    useEffect(() => {
        fetchIncome();
        fetchExpense();
    }, []);

    async function fetchIncome() {
        try {

            const token = localStorage.getItem("token");

            const response = await api.get("/income/all", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setIncome(response.data);

        } catch (err) {
            console.log(err);
        }
    }

    async function fetchExpense() {
        try {

            const token = localStorage.getItem("token");

            const response = await api.get("/expense/all", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setExpense(response.data);

        } catch (err) {
            console.log(err);
        }
    }

    const totalIncome = income.reduce(
        (sum, item) => sum + Number(item.amount),
        0
    );

    const totalExpense = expense.reduce(
        (sum, item) => sum + Number(item.amount),
        0
    );

    const balance = totalIncome - totalExpense;

    return (
        <>
            <Sidebar />

            <div className="dashboard-container">
                <h1 className="dashboard-title">Dashboard</h1>

                <br />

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

                    <SummaryCard
                        title="Balance"
                        amount={balance}
                        color="blue"
                    />
                </div>

                <br />
                <br />

                <h2>Recent Income</h2>

                <table
                    border="1"
                    cellPadding="10"
                    style={{
                        width: "100%",
                        borderCollapse: "collapse"
                    }}
                >
                    <thead>
                        <tr>
                            <th>Source</th>
                            <th>Amount</th>
                            <th>Date</th>
                        </tr>
                    </thead>

                    <tbody>
                        {income.slice(0, 5).map((item) => (
                            <tr key={item.income_id}>
                                <td>{item.source}</td>
                                <td>₹ {item.amount}</td>
                                <td>{item.income_date.substring(0, 10)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <br />
                <br />

                <h2>Recent Expenses</h2>

                <table
                    border="1"
                    cellPadding="10"
                    style={{
                        width: "100%",
                        borderCollapse: "collapse"
                    }}
                >
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th>Amount</th>
                            <th>Date</th>
                        </tr>
                    </thead>

                    <tbody>
                        {expense.slice(0, 5).map((item) => (
                            <tr key={item.expense_id}>
                                <td>{item.category}</td>
                                <td>₹ {item.amount}</td>
                                <td>{item.expense_date.substring(0, 10)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <br />
                <br />

                <Charts
                    totalIncome={totalIncome}
                    totalExpense={totalExpense}
                />

            </div>
        </>
    );
}

export default Dashboard;