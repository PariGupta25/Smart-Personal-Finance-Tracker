import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = [
  "#4f46e5",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
];

function PieChart({ categoryBreakdown = [] }) {
  const hasData = categoryBreakdown.length > 0;

  const data = {
    labels: categoryBreakdown.map((item) => item.category),
    datasets: [
      {
        data: categoryBreakdown.map((item) => item.total),
        backgroundColor: categoryBreakdown.map(
          (_, idx) => PALETTE[idx % PALETTE.length]
        ),
        borderWidth: 2,
        borderColor: "#ffffff",
      },
    ],
  };

  return (
    <section className="section-card">
      <div className="section-header">
        <h2 className="section-title">Expenses by Category</h2>
      </div>

      {hasData ? (
        <div style={{ maxWidth: "300px", margin: "0 auto" }}>
          <Doughnut
            data={data}
            options={{
              responsive: true,
              plugins: {
                legend: {
                  position: "bottom",
                },
              },
            }}
          />
        </div>
      ) : (
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          Add expense entries to see your spending breakdown by category.
        </p>
      )}
    </section>
  );
}

export default PieChart;
