import { useCallback, useEffect, useId, useState } from "react";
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

function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function escapeCsvCell(value) {
  const str = String(value ?? "");
  if (/[",\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function TransactionManager({
  title,
  endpoint,
  idField,
  labelField,
  labelTitle,
  dateField,
  suggestions = [],
}) {
  const initialForm = {
    [labelField]: "",
    amount: "",
    [dateField]: new Date().toISOString().slice(0, 10),
    notes: "",
  };

  const [items, setItems] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [month, setMonth] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("date_desc");
  const [form, setForm] = useState(initialForm);
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  const datalistId = useId();
  const labelInputId = useId();
  const amountInputId = useId();
  const dateInputId = useId();
  const notesInputId = useId();
  const monthInputId = useId();
  const searchInputId = useId();
  const sortSelectId = useId();

  const buildQueryString = useCallback(
    (selectedMonth, selectedSearch, selectedSort) => {
      const params = new URLSearchParams();
      if (selectedMonth) params.set("month", selectedMonth);
      if (selectedSearch.trim()) params.set("search", selectedSearch.trim());
      if (selectedSort) params.set("sort", selectedSort);
      const str = params.toString();
      return str ? `?${str}` : "";
    },
    []
  );

  const fetchItems = useCallback(
    async (
      selectedMonth = month,
      selectedSearch = search,
      selectedSort = sort
    ) => {
      try {
        const query = buildQueryString(
          selectedMonth,
          selectedSearch,
          selectedSort
        );
        const response = await api.get(`/${endpoint}/all${query}`);
        setItems(Array.isArray(response.data) ? response.data : []);
        setErrorMessage(null);
      } catch (err) {
        setErrorMessage(
          getErrorMessage(err, `Failed to load ${title.toLowerCase()} records.`)
        );
      }
    },
    [buildQueryString, endpoint, month, search, sort, title]
  );

  useEffect(() => {
    let active = true;

    async function loadItems() {
      try {
        const query = buildQueryString(month, search, sort);
        const response = await api.get(`/${endpoint}/all${query}`);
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
  }, [buildQueryString, endpoint, month, search, sort, title]);

  function resetForm() {
    setForm({
      [labelField]: "",
      amount: "",
      [dateField]: new Date().toISOString().slice(0, 10),
      notes: "",
    });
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
      await fetchItems(month, search, sort);
    } catch (err) {
      setErrorMessage(
        getErrorMessage(err, `Failed to save ${title.toLowerCase()}.`)
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(item) {
    const confirmed = window.confirm(
      `Delete "${item[labelField]}" (₹ ${formatCurrency(item.amount)})?`
    );
    if (!confirmed) return;

    setStatusMessage(null);
    setErrorMessage(null);
    const id = item[idField];

    try {
      await api.delete(`/${endpoint}/delete/${id}`);
      if (editingId === id) {
        resetForm();
      }
      setStatusMessage(`${title} deleted successfully.`);
      await fetchItems(month, search, sort);
    } catch (err) {
      setErrorMessage(
        getErrorMessage(err, `Failed to delete ${title.toLowerCase()}.`)
      );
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

  function exportCsv() {
    const headers = [labelTitle, "Amount", "Date", "Notes"];
    const rows = items.map((item) => [
      escapeCsvCell(item[labelField]),
      escapeCsvCell(item.amount),
      escapeCsvCell(formatDate(item[dateField])),
      escapeCsvCell(item.notes || ""),
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${endpoint}-${month || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const totalAmount = items.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="dashboard-container">
        <div className="page-header">
          <div>
            <h1 className="dashboard-title">{title}</h1>
            <p className="page-subtitle">
              Total ({month || "All Time"}):{" "}
              <strong>₹ {formatCurrency(totalAmount)}</strong>
            </p>
          </div>

          <div className="toolbar">
            <label className="month-filter" htmlFor={monthInputId}>
              <span>Month</span>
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
            <button
              type="button"
              className="btn btn-secondary"
              onClick={exportCsv}
              disabled={items.length === 0}
            >
              Export CSV
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="banner banner-success" role="status">
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div className="banner banner-error" role="alert">
            {errorMessage}
          </div>
        )}

        <section className="section-card">
          <div className="section-header">
            <h2 className="section-title">
              {editingId ? `Edit ${title}` : `Add New ${title}`}
            </h2>
          </div>

          <form className="transaction-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor={labelInputId}>{labelTitle}</label>
              <input
                id={labelInputId}
                type="text"
                list={suggestions.length > 0 ? datalistId : undefined}
                placeholder={`Enter ${labelTitle.toLowerCase()}`}
                value={form[labelField]}
                onChange={(e) =>
                  setForm({ ...form, [labelField]: e.target.value })
                }
                required
              />
              {suggestions.length > 0 && (
                <datalist id={datalistId}>
                  {suggestions.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
              )}
            </div>

            <div className="form-field">
              <label htmlFor={amountInputId}>Amount (₹)</label>
              <input
                id={amountInputId}
                type="number"
                placeholder="0.00"
                step="0.01"
                min="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor={dateInputId}>Date</label>
              <input
                id={dateInputId}
                type="date"
                value={form[dateField]}
                onChange={(e) =>
                  setForm({ ...form, [dateField]: e.target.value })
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor={notesInputId}>Notes (optional)</label>
              <input
                id={notesInputId}
                type="text"
                placeholder="Add a note..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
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
                  className="btn btn-secondary"
                  onClick={resetForm}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="section-card">
          <div className="section-header">
            <h2 className="section-title">{title} History</h2>

            <div className="toolbar">
              <div className="form-field" style={{ minWidth: "190px" }}>
                <label htmlFor={searchInputId} className="visually-hidden">
                  Search {title}
                </label>
                <input
                  id={searchInputId}
                  type="search"
                  placeholder={`Search ${labelTitle.toLowerCase()} or notes...`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor={sortSelectId} className="visually-hidden">
                  Sort {title}
                </label>
                <select
                  id={sortSelectId}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="date_desc">Newest First</option>
                  <option value="date_asc">Oldest First</option>
                  <option value="amount_desc">Highest Amount</option>
                  <option value="amount_asc">Lowest Amount</option>
                </select>
              </div>
            </div>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label={`${title} records table`}
            className="table-wrapper"
          >
            <table className="data-table">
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
                    <td colSpan="5">
                      No {title.toLowerCase()} records found.
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item[idField]}>
                      <td data-label={labelTitle}>{item[labelField]}</td>
                      <td data-label="Amount">₹ {formatCurrency(item.amount)}</td>
                      <td data-label="Date">{formatDate(item[dateField])}</td>
                      <td data-label="Notes">{item.notes || "-"}</td>
                      <td data-label="Action">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-success"
                            onClick={() => handleEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="btn btn-danger"
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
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

export default TransactionManager;
