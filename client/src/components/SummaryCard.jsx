function formatCurrency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function SummaryCard({ title, amount, color }) {
  return (
    <div
      className="summary-card"
      style={{
        borderTop: `4px solid ${color}`,
      }}
    >
      <div className="summary-card-label">{title}</div>
      <div className="summary-card-amount" style={{ color }}>
        ₹ {formatCurrency(amount)}
      </div>
    </div>
  );
}

export default SummaryCard;
