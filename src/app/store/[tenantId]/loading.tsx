import { Loader2 } from "lucide-react";

export default function StorefrontLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#e6decb]">
        <div className="h-full w-2/5 animate-[marquee-scroll_0.75s_linear_infinite] bg-[#1d4332]" />
      </div>
      <div className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#c5a869] bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#1d4332] shadow-md backdrop-blur">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span>Loading...</span>
      </div>
      <div className="space-y-4 animate-pulse">
        <div className="h-44 rounded-2xl bg-[#efe9dc]" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-56 rounded-2xl bg-[#efe9dc]" />
          <div className="h-56 rounded-2xl bg-[#efe9dc]" />
          <div className="hidden h-56 rounded-2xl bg-[#efe9dc] lg:block" />
          <div className="hidden h-56 rounded-2xl bg-[#efe9dc] lg:block" />
        </div>
      </div>
    </div>
  );
}
