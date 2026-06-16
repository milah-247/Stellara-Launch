import Navbar from "@/components/Navbar";
import Link from "next/link";

// Stats are fetched server-side in production via backend API
const STATS = { launches: 124, xlmRaised: "1,240,000", migrated: 18 };

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-16 text-center">
        <h1 className="text-5xl font-extrabold mb-4 bg-gradient-to-r from-brand to-purple-300 bg-clip-text text-transparent">
          Launch Anything on Stellar
        </h1>
        <p className="text-gray-400 text-lg mb-8">
          Permissionless token launches with automatic DEX migration.
        </p>
        <div className="flex justify-center gap-4 mb-16">
          <Link href="/create" className="px-6 py-3 bg-brand rounded-xl font-semibold hover:bg-brand-dark">
            Create Token
          </Link>
          <Link href="/launches" className="px-6 py-3 bg-gray-800 rounded-xl font-semibold hover:bg-gray-700">
            Browse Launches
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {[
            { label: "Total Launches", value: STATS.launches },
            { label: "XLM Raised", value: `${STATS.xlmRaised} XLM` },
            { label: "Migrated to DEX", value: STATS.migrated },
          ].map(({ label, value }) => (
            <div key={label} className="bg-gray-900 rounded-xl p-6">
              <p className="text-3xl font-bold text-brand">{value}</p>
              <p className="text-gray-400 text-sm mt-1">{label}</p>
            </div>
          ))}
        </div>
      </main>
    </>
  );
}
