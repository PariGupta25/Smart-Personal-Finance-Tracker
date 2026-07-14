function SummaryCard({ title, amount, color }) {
    return (
        <div
            style={{
                background: "white",
                padding: "20px",
                borderRadius: "10px",
                width: "250px",
                boxShadow: "0 3px 10px rgba(0,0,0,0.15)",
                borderTop: `6px solid ${color}`
            }}
        >
            <h3>{title}</h3>

            <h1
                style={{
                    color: color,
                    marginTop: "10px"
                }}
            >
                ₹ {amount}
            </h1>
        </div>
    );
}

export default SummaryCard;