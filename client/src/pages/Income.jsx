import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

function Income() {

    const [income, setIncome] = useState([]);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        source: "",
        amount: "",
        income_date: "",
        notes: ""
    });

    useEffect(() => {
        fetchIncome();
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

    async function addIncome(e) {

        e.preventDefault();

        try {

            const token = localStorage.getItem("token");

            if (editingId) {

                await api.put(`/income/update/${editingId}`, form, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                alert("Income Updated Successfully");

                setEditingId(null);

            } else {

                await api.post("/income/add", form, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                alert("Income Added Successfully");

            }

            setForm({
                source: "",
                amount: "",
                income_date: "",
                notes: ""
            });

            fetchIncome();

        } catch (err) {

            console.log(err);
            alert("Something went wrong");

        }

    }

    async function deleteExpense(id) {

        try {

            const token = localStorage.getItem("token");

            await api.delete(`/expense/delete/${id}`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            alert("Expense Deleted Successfully");

            fetchExpense();

        } catch (err) {

            console.log(err);
            alert("Error deleting expense");

        }

    }

    function editExpense(item) {

        setEditingId(item.expense_id);

        setForm({
            source: item.source,
            amount: item.amount,
            expense_date: item.expense_date.substring(0, 10),
            notes: item.notes
        });

    }

    return (

        <>
            <Sidebar />

            <div
                style={{
                    marginLeft: "240px",
                    padding: "40px"
                }}
            >

                <h1>Income</h1>

                <br />

                <form onSubmit={addIncome}>

                    <input
                        type="text"
                        placeholder="Source"
                        value={form.source}
                        onChange={(e) =>
                            setForm({ ...form, source: e.target.value })
                        }
                    />

                    <br /><br />

                    <input
                        type="number"
                        placeholder="Amount"
                        value={form.amount}
                        onChange={(e) =>
                            setForm({ ...form, amount: e.target.value })
                        }
                    />

                    <br /><br />

                    <input
                        type="date"
                        value={form.income_date}
                        onChange={(e) =>
                            setForm({ ...form, income_date: e.target.value })
                        }
                    />

                    <br /><br />

                    <input
                        type="text"
                        placeholder="Notes"
                        value={form.notes}
                        onChange={(e) =>
                            setForm({ ...form, notes: e.target.value })
                        }
                    />

                    <br /><br />

                    <button type="submit">
                        {editingId ? "Update Income" : "Add Income"}
                    </button>

                </form>

                <br /><br />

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
                            <th>Notes</th>
                            <th>Action</th>
                        </tr>

                    </thead>

                    <tbody>

                        {income.map((item) => (

                            <tr key={item.income_id}>

                                <td>{item.source}</td>
                                <td>₹ {item.amount}</td>
                                <td>{item.income_date.substring(0, 10)}</td>
                                <td>{item.notes}</td>

                                <td>

                                    <button
                                        onClick={() => editIncome(item)}
                                        style={{
                                            background: "green",
                                            color: "white",
                                            border: "none",
                                            padding: "6px 12px",
                                            marginRight: "10px",
                                            borderRadius: "5px",
                                            cursor: "pointer"
                                        }}
                                    >
                                        Edit
                                    </button>

                                    <button
                                        onClick={() => deleteIncome(item.income_id)}
                                        style={{
                                            background: "red",
                                            color: "white",
                                            border: "none",
                                            padding: "6px 12px",
                                            borderRadius: "5px",
                                            cursor: "pointer"
                                        }}
                                    >
                                        Delete
                                    </button>

                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </>

    );

}

export default Income;