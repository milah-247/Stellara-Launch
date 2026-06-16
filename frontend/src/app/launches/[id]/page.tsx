import Navbar from "@/components/Navbar";
import TradePanel from "@/components/TradePanel";
import BondingCurveChart from "@/components/BondingCurveChart";
import type { Launch } from "@/lib/types";
import { currentPrice } from "@/lib/bonding";

async function getLaunch(id: number): Promise<Launch | null> {
  // In production: await fetch(`${process.env.BACKEND_URL}/launches/${id}`)
  return null;
}

export default async function LaunchDetailPage({ params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  const launch = await getLaunch(id);

  if (!launch) {
    return (
      <>
        <Navbar />
        <p className="text-center py-24 text-gray-500">Launch #{id} not found.</p>
      </>
    );
  }

  const vXlm = 1_000n * 10_000_000n;
  const vTokens = launch.totalSupply - launch.sold;
  const price = currentPrice(vXlm, vTokens);
  const progress = Number(launch.xlmRaised * 100n / launch.targetXlm);
  const mcap = (price * Number(launch.sold) / 1e7).toFixed(2);

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: chart + stats */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-brand flex items-center justify-center text-2xl font-bold">
              {launch.name.toString()[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{launch.name.toString()}</h1>
              <p className="text-sm text-gray-400">{launch.token.toString()}</p>
            </div>
            {launch.migrated && (
              <span className="ml-auto bg-green-900 text-green-400 text-xs px-3 py-1 rounded-full">
                ✓ Migrated to DEX
              </span>
            )}
          </div>

          <BondingCurveChart
            virtualXlm={vXlm}
            virtualTokens={vTokens}
            totalSupply={launch.totalSupply}
            currentSold={launch.sold}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: "Price", value: `${price.toFixed(7)} XLM` },
              { label: "Market Cap", value: `${mcap} XLM` },
              { label: "XLM Raised", value: `${Number(launch.xlmRaised) / 1e7}` },
              { label: "Target", value: `${Number(launch.targetXlm) / 1e7} XLM` },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-900 rounded-xl p-4">
                <p className="text-xs text-gray-500">{label}</p>
                <p className="font-semibold mt-1">{value}</p>
              </div>
            ))}
          </div>

          {/* Funding progress */}
          <div className="bg-gray-900 rounded-xl p-4">
            <div className="flex justify-between text-sm mb-2">
              <span>Funding Progress</span>
              <span>{progress.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-2">
              <div className="bg-brand h-2 rounded-full" style={{ width: `${Math.min(progress, 100)}%` }} />
            </div>
          </div>
        </div>

        {/* Right: trade panel */}
        <div>
          <TradePanel launchId={id} virtualXlm={vXlm} virtualTokens={vTokens} />
        </div>
      </main>
    </>
  );
}
