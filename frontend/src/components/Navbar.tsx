"use client";
import Link from "next/link";

export default function Navbar() {
  return (
    <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
      <Link href="/" className="text-xl font-bold text-brand">🚀 Stellara Launch</Link>
      <div className="flex gap-6 text-sm text-gray-400">
        <Link href="/launches" className="hover:text-white">Launches</Link>
        <Link href="/create" className="hover:text-white">Create</Link>
      </div>
      <button className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-dark text-sm font-medium">
        Connect Wallet
      </button>
    </nav>
  );
}
