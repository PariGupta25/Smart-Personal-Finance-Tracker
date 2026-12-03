import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

function TrendChart({ monthlyTrend = [] }) {
  const hasData = monthlyTrend.length > 0;

  const data = {
    labels: monthlyTrend.map((m) => m.month),
    datasets: [
      {
        label: "Income (₹)",
        data: monthlyTrend.map((m) => m.income),
        backgroundColor: "#10b981",
        borderRadius: 6,
      },
      {
        label: "Expense (₹)",
        data: monthlyTrend.map((m) => m.expense),
        backgroundColor: "#ef4444",
        borderRadius: 6,
      },
    ],
  };

  return (
    <section className="section-card">
      <div className="section-header">
        <h2 className="section-title">6-Month Cash Flow Trend</h2>
      </div>

      {hasData ? (
        <Bar
          data={data}
          options={{
            responsive: true,
            plugins: {
              legend: {
                position: "top",
              },
            },
            scales: {
              y: {
                beginAtZero: true,
              },
            },
          }}
        />
      ) : (
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          Add income or expenses to see monthly cash-flow trends.
        </p>
      )}
    </section>
  );
}

export default TrendChart;
