import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/Auth.css";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      await api.post("/auth/register", form);
      navigate("/");
    } catch (err) {
      if (err.response) {
        setErrorMessage(
          err.response.data.message ||
            err.response.data.error ||
            "Registration failed"
        );
      } else {
        setErrorMessage("Cannot reach server. Make sure the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-container">
      <h2 style={{ textAlign: "center", marginBottom: "20px" }}>Register</h2>

      {errorMessage && (
        <div
          style={{
            padding: "10px",
            marginBottom: "14px",
            background: "#fee2e2",
            color: "#991b1b",
            borderRadius: "6px",
            fontSize: "14px",
          }}
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleRegister}>
        <input
          type="text"
          placeholder="Full Name"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          required
          style={{ width: "100%", padding: "10px" }}
        />

        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          style={{ width: "100%", padding: "10px" }}
        />

        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          required
          style={{ width: "100%", padding: "10px" }}
        />

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: "10px",
            marginTop: "10px",
          }}
        >
          {loading ? "Registering..." : "Register"}
        </button>
      </form>

      <br />

      <p style={{ textAlign: "center" }}>
        Already have an account? <Link to="/">Login</Link>
      </p>
    </div>
  );
}

export default Register;
