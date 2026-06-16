"use client";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
  Legend,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { curvePoints, currentPrice } from "@/lib/bonding";

ChartJS.register(LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend);

interface Props {
  virtualXlm: bigint;
  virtualTokens: bigint;
  totalSupply: bigint;
  currentSold: bigint;
}

export default function BondingCurveChart({ virtualXlm, virtualTokens, totalSupply, currentSold }: Props) {
  const pts = curvePoints(virtualXlm, virtualTokens + currentSold, totalSupply);
  const price = currentPrice(virtualXlm, virtualTokens);

  const options: ChartOptions<"line"> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (c) => `${c.parsed.y.toFixed(7)} XLM` } },
    },
    scales: {
      x: { title: { display: true, text: "Tokens Sold", color: "#9CA3AF" }, ticks: { color: "#6B7280" }, grid: { color: "#1F2937" } },
      y: { title: { display: true, text: "Price (XLM)", color: "#9CA3AF" }, ticks: { color: "#6B7280" }, grid: { color: "#1F2937" } },
    },
  };

  const data = {
    labels: pts.map((p) => p.sold.toFixed(0)),
    datasets: [
      {
        label: "Price",
        data: pts.map((p) => p.price),
        borderColor: "#7C3AED",
        backgroundColor: "rgba(124,58,237,0.1)",
        fill: true,
        tension: 0.4,
        pointRadius: 0,
      },
      {
        label: "Current",
        data: pts.map((p) =>
          Math.abs(p.sold - Number(currentSold) / 1e7) < (Number(totalSupply) / 1e7 / 50)
            ? price
            : null
        ),
        borderColor: "#10B981",
        pointBackgroundColor: "#10B981",
        pointRadius: 6,
        showLine: false,
      },
    ],
  };

  return <Line data={data} options={options} />;
}
