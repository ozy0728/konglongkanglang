import Link from "next/link";

export default function ShopPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="flex flex-col items-center gap-4">
        <h1 className="text-2xl font-semibold">Shop</h1>
        <p className="text-sm text-[#666]">Coming soon.</p>
        <Link
          href="/dino"
          className="rounded-md border px-3 py-1 text-sm hover:bg-[#f2f2f2] dark:hover:bg-[#1a1a1a]"
        >
          Back to Game
        </Link>
      </div>
    </div>
  );
} 