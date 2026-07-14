import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/Auth.css";

function Register() {

    const navigate = useNavigate();

    const [form, setForm] = useState({
        full_name: "",
        email: "",
        password: ""
    });

    async function handleRegister(e) {

        e.preventDefault();

        try {

            await api.post("/auth/register", form);

            alert("Registration Successful");

            navigate("/");

        }

        catch (err) {

            if (err.response) {
                alert(err.response.data.message || err.response.data.error);
            }

            else {
                alert("Server Error");
            }

        }

    }

    return (

        <div 
            className="auth-container">
                

            <h2 style={{ textAlign: "center" }}>
                Register
            </h2>

            <br />

            <form onSubmit={handleRegister}>

                <input
                    type="text"
                    placeholder="Full Name"
                    value={form.full_name}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            full_name: e.target.value
                        })
                    }
                    style={{ width: "100%", padding: "10px" }}
                />

                <br /><br />

                <input
                    type="email"
                    placeholder="Email"
                    value={form.email}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            email: e.target.value
                        })
                    }
                    style={{ width: "100%", padding: "10px" }}
                />

                <br /><br />

                <input
                    type="password"
                    placeholder="Password"
                    value={form.password}
                    onChange={(e) =>
                        setForm({
                            ...form,
                            password: e.target.value
                        })
                    }
                    style={{ width: "100%", padding: "10px" }}
                />

                <br /><br />

                <button
                    type="submit"
                    style={{
                        width: "100%",
                        padding: "10px"
                    }}
                >
                    Register
                </button>

            </form>

            <br />

            <p style={{ textAlign: "center" }}>
                Already have an account?
                <Link to="/"> Login</Link>
            </p>

        </div>

    );

}

export default Register;