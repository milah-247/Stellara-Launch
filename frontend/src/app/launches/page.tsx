import Navbar from "@/components/Navbar";
import LaunchCard from "@/components/LaunchCard";
import type { Launch } from "@/lib/types";
import { currentPrice } from "@/lib/bonding";

async function getLaunches(): Promise<Launch[]> {
  // In production: fetch from backend API
  // const res = await fetch(`${process.env.BACKEND_URL}/launches`);
  // return res.json();
  return [];
}

export default async function LaunchesPage() {
  const launches = await getLaunches();

  return (
    <>
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold">All Launches</h2>
          <span className="text-gray-400 text-sm">{launches.length} tokens</span>
        </div>

        {launches.length === 0 ? (
          <p className="text-center text-gray-500 py-24">No launches yet. Be the first!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {launches.map((l) => (
              <LaunchCard
                key={l.id}
                launch={l}
                price={currentPrice(l.sold > 0n ? BigInt(1000 * 1e7) : 1000n, l.totalSupply - l.sold)}
              />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
