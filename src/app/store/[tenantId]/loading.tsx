import { Loader2 } from "lucide-react";

export default function StorefrontLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#e6decb]">
        <div className="h-full w-2/5 animate-[marquee-scroll_0.75s_linear_infinite] bg-[#1d4332]" />
      </div>
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/10 backdrop-blur-[1px]">
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#c5a869] bg-white/95 px-6 py-4 text-[#1d4332] shadow-lg backdrop-blur">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/codend-logo.svg"
            alt="Loading"
            className="h-9 w-auto max-w-[110px] object-contain"
          />
          <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>please wait...</span>
          </div>
        </div>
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
