import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import api from "../services/api";
import "../styles/Auth.css";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [wakingUp, setWakingUp] = useState(false);
  const wakeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
    };
  }, []);

  async function handleRegister(e) {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);
    setWakingUp(false);

    wakeTimerRef.current = setTimeout(() => {
      setWakingUp(true);
    }, 4000);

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
      if (wakeTimerRef.current) clearTimeout(wakeTimerRef.current);
      setWakingUp(false);
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <BrandLogo />
          <div>
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">
              Start tracking your personal finances in minutes
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="auth-alert auth-alert-error" role="alert">
            {errorMessage}
          </div>
        )}

        {wakingUp && (
          <div className="auth-alert auth-alert-info" role="status">
            Waking up the server (free hosting cold start can take ~30s)... please wait.
          </div>
        )}

        <form className="auth-form" onSubmit={handleRegister}>
          <div className="field">
            <label htmlFor="register-name">Full Name</label>
            <input
              id="register-name"
              name="full_name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              placeholder="Pari Gupta"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
            <div className="error-msg">Please enter your full name.</div>
          </div>

          <div className="field">
            <label htmlFor="register-email">Email Address</label>
            <span id="register-email-hint" className="hint">
              Format: you@example.com
            </span>
            <input
              id="register-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              aria-describedby="register-email-hint"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <div className="error-msg">
              Please enter a valid email address.
            </div>
          </div>

          <div className="field">
            <label htmlFor="register-password">Password</label>
            <span id="register-password-hint" className="hint">
              Minimum 6 characters recommended
            </span>
            <div className="password-wrapper">
              <input
                id="register-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                enterKeyHint="done"
                minLength={6}
                aria-describedby="register-password-hint"
                placeholder="Create a password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <div className="error-msg">
              Please enter at least 6 characters.
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/">Sign in</Link>
        </p>
      </div>
    </main>
  );
}

export default Register;
