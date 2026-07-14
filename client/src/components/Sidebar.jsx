import { Link, useNavigate } from "react-router-dom";

function Sidebar() {

    const navigate = useNavigate();

    function logout() {
        localStorage.removeItem("token");
        navigate("/");
    }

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
                padding: "20px"
            }}
        >
            <h2
            style={{
                color: "#ffffff",
                fontWeight: "bold",
                fontSize: "34px",
                marginBottom: "30px"
            }}
            >
            💰 Finance Tracker
            </h2>

            <hr style={{ margin: "20px 0" }} />

            <p>
                <Link
                    to="/dashboard"
                    style={{ color: "white", textDecoration: "none" }}
                >
                    Dashboard
                </Link>
            </p>

            <br />

            <p>
                <Link
                    to="/income"
                    style={{ color: "white", textDecoration: "none" }}
                >
                    Income
                </Link>
            </p>

            <br />

            <p>
                <Link
                    to="/expense"
                    style={{ color: "white", textDecoration: "none" }}
                >
                    Expense
                </Link>
            </p>

            <br /><br />

            <button
                onClick={logout}
                style={{
                    width: "100%",
                    padding: "10px",
                    cursor: "pointer"
                }}
            >
                Logout
            </button>
        </div>
    );
}

export default Sidebar;