import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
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

function Charts({ totalIncome, totalExpense }) {

    const data = {
        labels: ["Income", "Expense"],
        datasets: [
            {
                label: "Amount",
                data: [totalIncome, totalExpense]
            }
        ]
    };

    return (
        <div
            style={{
                width: "700px",
                marginTop: "40px"
            }}
        >
        <Bar
            data={data}
            options={{
                responsive: true,
                plugins: {
                    legend: {
                        position: "top"
                    },
                    title: {
                        display: true,
                        text: "Income vs Expense"
                    }
                }
            }}
        />
        </div>
    );
}

export default Charts;