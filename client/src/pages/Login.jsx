import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";
import api from "../services/api";
import "../styles/Auth.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

  async function handleLogin(e) {
    e.preventDefault();
    setErrorMessage("");
    setLoading(true);
    setWakingUp(false);

    wakeTimerRef.current = setTimeout(() => {
      setWakingUp(true);
    }, 4000);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      localStorage.setItem("token", response.data.token);
      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }
      navigate("/dashboard");
    } catch (err) {
      if (err.response) {
        setErrorMessage(
          err.response.data.message ||
            err.response.data.error ||
            "Sign in failed. Please check your credentials."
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

  async function handleDemoLogin() {
    setErrorMessage("");
    setLoading(true);
    setWakingUp(false);

    wakeTimerRef.current = setTimeout(() => {
      setWakingUp(true);
    }, 4000);

    try {
      const response = await api.post("/auth/demo");
      localStorage.setItem("token", response.data.token);
      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }
      navigate("/dashboard");
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Could not start demo session."
      );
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
            <h1 className="auth-title">Welcome back</h1>
            <p className="auth-subtitle">
              Sign in to manage your income, expenses, and budgets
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

        <form className="auth-form" onSubmit={handleLogin}>
          <div className="field">
            <label htmlFor="login-email">Email Address</label>
            <span id="login-email-hint" className="hint">
              Enter the email you registered with (e.g., you@example.com)
            </span>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              enterKeyHint="next"
              aria-describedby="login-email-hint"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <div className="error-msg">
              Please enter a valid email address.
            </div>
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="password-wrapper">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                enterKeyHint="done"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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
              Please enter your password.
            </div>
          </div>

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </button>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading}
            style={{
              width: "100%",
              padding: "11px",
              background: "#f1f5f9",
              color: "#0f172a",
              border: "1px solid #cbd5e1",
              borderRadius: "8px",
              fontSize: "0.92rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try Demo Account (Sample Data)
          </button>
        </form>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Create account</Link>
        </p>
      </div>
    </main>
  );
}

export default Login;
