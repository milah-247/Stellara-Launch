"use client";
import { useState } from "react";
import { calcBuy, calcSell } from "@/lib/bonding";

interface Props {
  launchId: number;
  virtualXlm: bigint;
  virtualTokens: bigint;
}

export default function TradePanel({ launchId, virtualXlm, virtualTokens }: Props) {
  const [mode, setMode] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");

  const amountBig = BigInt(Math.floor(parseFloat(amount || "0") * 1e7));
  const estimate =
    mode === "buy"
      ? calcBuy(virtualXlm, virtualTokens, amountBig)
      : calcSell(virtualXlm, virtualTokens, amountBig);

  const slippage = 1n; // 1% — min_out = estimate * 99 / 100
  const minOut = (estimate * 99n) / 100n;

  return (
    <div className="bg-gray-900 rounded-xl p-5">
      <div className="flex mb-4 gap-2">
        {(["buy", "sell"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium capitalize ${
              mode === m ? "bg-brand" : "bg-gray-800 text-gray-400"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <label className="text-sm text-gray-400 block mb-1">
        {mode === "buy" ? "XLM to spend" : "Tokens to sell"}
      </label>
      <input
        type="number"
        min="0"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="0.0"
        className="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm mb-3 outline-none focus:ring-1 focus:ring-brand"
      />

      {amountBig > 0n && (
        <p className="text-xs text-gray-500 mb-3">
          Estimated {mode === "buy" ? "tokens" : "XLM"}: {(Number(estimate) / 1e7).toFixed(7)}
          <br />
          Min out (1% slippage): {(Number(minOut) / 1e7).toFixed(7)}
        </p>
      )}

      <button
        className="w-full py-2 rounded-lg bg-brand hover:bg-brand-dark font-medium text-sm"
        onClick={() => alert(`Submit tx: ${mode} ${amount} on launch #${launchId}`)}
      >
        {mode === "buy" ? "Buy Tokens" : "Sell Tokens"}
      </button>
    </div>
  );
}
