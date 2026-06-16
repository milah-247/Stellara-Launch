"use client";
import { useState } from "react";
import Navbar from "@/components/Navbar";

type Step = 1 | 2 | 3;

interface FormData {
  name: string; symbol: string; description: string;
  totalSupply: string; targetXlm: string; virtualXlm: string;
}

const DEFAULT: FormData = { name: "", symbol: "", description: "", totalSupply: "1000000000", targetXlm: "10000", virtualXlm: "1000" };

export default function CreatePage() {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormData>(DEFAULT);

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const CREATION_FEE = 10; // XLM

  return (
    <>
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="flex gap-2 mb-10">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1.5 rounded-full ${step >= s ? "bg-brand" : "bg-gray-800"}`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Step 1 — Token Information</h2>
            {(["name", "symbol", "description"] as const).map((f) => (
              <div key={f}>
                <label className="text-sm text-gray-400 capitalize">{f}</label>
                {f === "description" ? (
                  <textarea
                    value={form[f]}
                    onChange={set(f)}
                    rows={3}
                    className="w-full mt-1 bg-gray-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-brand"
                  />
                ) : (
                  <input
                    type="text"
                    value={form[f]}
                    onChange={set(f)}
                    className="w-full mt-1 bg-gray-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-brand"
                  />
                )}
              </div>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Step 2 — Launch Configuration</h2>
            {[
              { key: "totalSupply" as const, label: "Total Supply" },
              { key: "targetXlm" as const, label: "Target XLM" },
              { key: "virtualXlm" as const, label: "Initial Virtual Liquidity (XLM)" },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="text-sm text-gray-400">{label}</label>
                <input
                  type="number"
                  value={form[key]}
                  onChange={set(key)}
                  className="w-full mt-1 bg-gray-800 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Step 3 — Review & Deploy</h2>
            <div className="bg-gray-900 rounded-xl p-5 space-y-2 text-sm">
              {Object.entries(form).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="text-gray-400 capitalize">{k}</span>
                  <span className="font-medium truncate max-w-xs">{v || "—"}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-gray-800 pt-3 mt-3">
                <span className="text-gray-400">Creation Fee</span>
                <span className="font-semibold text-brand">{CREATION_FEE} XLM</span>
              </div>
            </div>
            <button
              className="w-full py-3 rounded-xl bg-brand hover:bg-brand-dark font-semibold"
              onClick={() => alert("Deploy transaction — connect wallet first")}
            >
              🚀 Deploy Token
            </button>
          </div>
        )}

        <div className="flex gap-4 mt-8">
          {step > 1 && (
            <button onClick={() => setStep((s) => (s - 1) as Step)} className="flex-1 py-2 rounded-lg bg-gray-800">
              Back
            </button>
          )}
          {step < 3 && (
            <button onClick={() => setStep((s) => (s + 1) as Step)} className="flex-1 py-2 rounded-lg bg-brand hover:bg-brand-dark">
              Next
            </button>
          )}
        </div>
      </main>
    </>
  );
}
