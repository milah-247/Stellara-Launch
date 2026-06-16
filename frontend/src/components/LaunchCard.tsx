import Link from "next/link";
import type { Launch } from "@/lib/types";

interface Props { launch: Launch; price: number }

export default function LaunchCard({ launch, price }: Props) {
  const progress = Number(launch.xlmRaised * 100n / launch.targetXlm);
  const mcap = (price * Number(launch.sold) / 1e7).toFixed(2);

  return (
    <Link href={`/launches/${launch.id}`}>
      <div className="bg-gray-900 rounded-xl p-4 hover:ring-1 hover:ring-brand cursor-pointer transition">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-brand flex items-center justify-center font-bold text-lg">
            {launch.name.toString()[0]}
          </div>
          <div>
            <p className="font-semibold">{launch.name.toString()}</p>
            <p className="text-xs text-gray-500 truncate w-32">{launch.creator.toString().slice(0, 8)}…</p>
          </div>
          {launch.migrated && (
            <span className="ml-auto text-xs bg-green-900 text-green-400 px-2 py-0.5 rounded-full">Migrated</span>
          )}
        </div>

        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">Price</span>
          <span>{price.toFixed(7)} XLM</span>
        </div>
        <div className="flex justify-between text-sm mb-3">
          <span className="text-gray-400">MCap</span>
          <span>{mcap} XLM</span>
        </div>

        <div className="w-full bg-gray-800 rounded-full h-1.5 mb-1">
          <div className="bg-brand h-1.5 rounded-full" style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
        <p className="text-xs text-gray-500 text-right">{progress.toFixed(1)}% funded</p>
      </div>
    </Link>
  );
}
