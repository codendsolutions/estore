export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      {/* Top shimmer bar */}
      <div className="h-1 w-full overflow-hidden rounded-full bg-[#e6decb]">
        <div className="h-full w-1/3 animate-pulse rounded-full bg-[#1d4332]" />
      </div>

      {/* Hero / Header skeleton */}
      <div className="grid gap-6 rounded-2xl border border-[#e6decb] bg-white/70 p-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-6">
          <div className="h-3 w-28 animate-pulse rounded-full bg-[#e6decb]" />
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[#e6decb]" />
          <div className="h-4 w-2/3 animate-pulse rounded-lg bg-[#e6decb]/80" />
          <div className="mt-4 h-10 w-36 animate-pulse rounded-lg bg-[#1d4332]/20" />
        </div>
        <div className="aspect-[4/3] animate-pulse rounded-xl bg-[#e6decb]/70 md:col-span-6" />
      </div>

      {/* Cards skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="space-y-3 rounded-2xl border border-[#e6decb] bg-white/70 p-4"
          >
            <div className="aspect-[4/3] animate-pulse rounded-xl bg-[#e6decb]/70" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-[#e6decb]" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-[#e6decb]/70" />
          </div>
        ))}
      </div>
    </div>
  );
}
