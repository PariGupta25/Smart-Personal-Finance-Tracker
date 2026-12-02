import { useCallback, useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import api from "../services/api";
import "../styles/Dashboard.css";

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    fallback
  );
}

function formatDate(value) {
  if (!value) return "";
  return String(value).substring(0, 10);
}

function TransactionManager({
  title,
  endpoint,
  idField,
  labelField,
  labelTitle,
  dateField,
}) {
  const initialForm = {
    [labelField]: "",
    amount: "",
    [dateField]: "",
    notes: "",
  };

  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      const response = await api.get(`/${endpoint}/all`);
      setItems(Array.isArray(response.data) ? response.data : []);
      setErrorMessage(null);
    } catch (err) {
      setErrorMessage(
        getErrorMessage(err, `Failed to load ${title.toLowerCase()} records.`)
      );
    }
  }, [endpoint, title]);

  useEffect(() => {
    let active = true;

    async function loadItems() {
      try {
        const response = await api.get(`/${endpoint}/all`);
        if (active) {
          setItems(Array.isArray(response.data) ? response.data : []);
          setErrorMessage(null);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            getErrorMessage(
              err,
              `Failed to load ${title.toLowerCase()} records.`
            )
          );
        }
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, [endpoint, title]);

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);
    setLoading(true);

    try {
      const payload = {
        [labelField]: form[labelField].trim(),
        amount: Number(form.amount),
        [dateField]: form[dateField],
        notes: form.notes.trim(),
      };

      if (editingId) {
        await api.put(`/${endpoint}/update/${editingId}`, payload);
        setStatusMessage(`${title} updated successfully.`);
      } else {
        await api.post(`/${endpoint}/add`, payload);
        setStatusMessage(`${title} added successfully.`);
      }

      resetForm();
      await fetchItems();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, `Failed to save ${title.toLowerCase()}.`));
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id) {
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      await api.delete(`/${endpoint}/delete/${id}`);
      if (editingId === id) {
        resetForm();
      }
      setStatusMessage(`${title} deleted successfully.`);
      await fetchItems();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, `Failed to delete ${title.toLowerCase()}.`));
    }
  }

  function handleEdit(item) {
    setStatusMessage(null);
    setErrorMessage(null);
    setEditingId(item[idField]);
    setForm({
      [labelField]: item[labelField] || "",
      amount: item.amount ?? "",
      [dateField]: formatDate(item[dateField]),
      notes: item.notes || "",
    });
  }

  const inputStyle = {
    width: "100%",
    maxWidth: "400px",
    padding: "10px",
    marginBottom: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    display: "block",
  };

  return (
    <>
      <Sidebar />

      <div className="dashboard-container">
        <h1 className="dashboard-title">{title}</h1>

        {statusMessage && (
          <div
            style={{
              padding: "10px 14px",
              marginBottom: "16px",
              background: "#dcfce7",
              color: "#166534",
              borderRadius: "6px",
              maxWidth: "400px",
            }}
          >
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div
            style={{
              padding: "10px 14px",
              marginBottom: "16px",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "6px",
              maxWidth: "400px",
            }}
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder={labelTitle}
            value={form[labelField]}
            onChange={(e) =>
              setForm({ ...form, [labelField]: e.target.value })
            }
            required
            style={inputStyle}
          />

          <input
            type="number"
            placeholder="Amount"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            required
            style={inputStyle}
          />

          <input
            type="date"
            value={form[dateField]}
            onChange={(e) =>
              setForm({ ...form, [dateField]: e.target.value })
            }
            required
            style={inputStyle}
          />

          <input
            type="text"
            placeholder="Notes (optional)"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            style={inputStyle}
          />

          <div style={{ display: "flex", gap: "10px", marginBottom: "28px" }}>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "10px 18px",
                background: "#2563eb",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              {loading
                ? "Saving..."
                : editingId
                  ? `Update ${title}`
                  : `Add ${title}`}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={{
                  padding: "10px 18px",
                  background: "#64748b",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <table>
          <thead>
            <tr>
              <th>{labelTitle}</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Notes</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan="5">No {title.toLowerCase()} records found.</td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item[idField]}>
                  <td>{item[labelField]}</td>
                  <td>₹ {item.amount}</td>
                  <td>{formatDate(item[dateField])}</td>
                  <td>{item.notes || "-"}</td>
                  <td>
                    <button
                      onClick={() => handleEdit(item)}
                      style={{
                        background: "green",
                        color: "white",
                        border: "none",
                        padding: "6px 12px",
                        marginRight: "10px",
                        borderRadius: "5px",
                        cursor: "pointer",
                      }}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(item[idField])}
                      style={{
                        background: "red",
                        color: "white",
                        border: "none",
                        padding: "6px 12px",
                        borderRadius: "5px",
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default TransactionManager;
