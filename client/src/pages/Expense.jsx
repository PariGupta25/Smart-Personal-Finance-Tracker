import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";

function Expense() {

    const [expense, setExpense] = useState([]);
    const [editingId, setEditingId] = useState(null);

    const [form, setForm] = useState({
        category: "",
        amount: "",
        expense_date: "",
        notes: ""
    });

    useEffect(() => {
        fetchExpense();
    }, []);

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

    if (err.response) {
        alert(err.response.data.message || err.response.data.error);
    } else {
        alert(err.message);
    }

}

    }

    async function addExpense(e) {

        e.preventDefault();

        try {

            const token = localStorage.getItem("token");

            if (editingId) {

                await api.put(`/expense/update/${editingId}`, form, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                alert("Expense Updated Successfully");

                setEditingId(null);

            } else {

                await api.post("/expense/add", form, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                alert("Expense Added Successfully");

            }

            setForm({
                category: "",
                amount: "",
                expense_date: "",
                notes: ""
            });

            fetchExpense();

        } catch (err) {

    console.log(err);

    if (err.response) {
        alert(err.response.data.message || err.response.data.error);
    } else {
        alert(err.message);
    }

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

    if (err.response) {
        alert(err.response.data.message || err.response.data.error);
    } else {
        alert(err.message);
    }

}

    }

    function editExpense(item) {

        setEditingId(item.expense_id);

        setForm({
            category: item.category,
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

                <h1>Expense</h1>

                <br />

                <form onSubmit={addExpense}>

                    <input
                        type="text"
                        placeholder="Category"
                        value={form.category}
                        onChange={(e) =>
                            setForm({ ...form, category: e.target.value })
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
                        value={form.expense_date}
                        onChange={(e) =>
                            setForm({ ...form, expense_date: e.target.value })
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
                        {editingId ? "Update Expense" : "Add Expense"}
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
                            <th>Category</th>
                            <th>Amount</th>
                            <th>Date</th>
                            <th>Notes</th>
                            <th>Action</th>
                        </tr>

                    </thead>

                    <tbody>

                        {expense.map((item) => (

                            <tr key={item.expense_id}>

                                <td>{item.category}</td>
                                <td>₹ {item.amount}</td>
                                <td>{item.expense_date.substring(0, 10)}</td>
                                <td>{item.notes}</td>

                                <td>

                                    <button
                                        onClick={() => editExpense(item)}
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
                                        onClick={() => deleteExpense(item.expense_id)}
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

export default Expense;