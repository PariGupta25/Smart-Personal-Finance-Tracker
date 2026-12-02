import { NavLink, useNavigate } from "react-router-dom";

function Sidebar() {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    navigate("/");
  }

  const linkStyle = ({ isActive }) => ({
    color: "white",
    textDecoration: "none",
    display: "block",
    padding: "10px 12px",
    borderRadius: "6px",
    background: isActive ? "#2563eb" : "transparent",
    marginBottom: "8px",
  });

  return (
    <div
      style={{
        width: "220px",
        height: "100vh",
        background: "#1f2937",
        color: "white",
        position: "fixed",
        left: 0,
        top: 0,
        padding: "20px",
      }}
    >
      <h2
        style={{
          color: "#ffffff",
          fontWeight: "bold",
          fontSize: "24px",
          marginBottom: "20px",
        }}
      >
        💰 Finance Tracker
      </h2>

      <hr style={{ margin: "20px 0", borderColor: "#374151" }} />

      <nav>
        <NavLink to="/dashboard" style={linkStyle}>
          Dashboard
        </NavLink>
        <NavLink to="/income" style={linkStyle}>
          Income
        </NavLink>
        <NavLink to="/expense" style={linkStyle}>
          Expense
        </NavLink>
      </nav>

      <button
        onClick={logout}
        style={{
          width: "100%",
          padding: "10px",
          marginTop: "24px",
          cursor: "pointer",
          background: "#ef4444",
          color: "white",
          border: "none",
          borderRadius: "6px",
          fontWeight: "bold",
        }}
      >
        Logout
      </button>
    </div>
  );
}

export default Sidebar;
