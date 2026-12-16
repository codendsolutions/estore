export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[#e6decb]">
        <div className="h-full w-1/3 animate-[marquee-scroll_0.9s_linear_infinite] bg-[#1d4332]" />
      </div>
      <div className="space-y-5 animate-pulse">
        <div className="h-52 rounded-2xl bg-[#efe9dc]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-64 rounded-2xl bg-[#efe9dc]" />
          <div className="h-64 rounded-2xl bg-[#efe9dc]" />
          <div className="hidden h-64 rounded-2xl bg-[#efe9dc] lg:block" />
          <div className="hidden h-64 rounded-2xl bg-[#efe9dc] lg:block" />
        </div>
      </div>
    </div>
  );
}
