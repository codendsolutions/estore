import { Loader2 } from "lucide-react";

export default function StorefrontLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="fixed inset-x-0 top-0 z-50 h-1 overflow-hidden bg-[#e6decb]">
        <div className="h-full w-2/5 animate-[marquee-scroll_0.75s_linear_infinite] bg-[#1d4332]" />
      </div>
      <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/5">
        <div className="flex flex-col items-center gap-1.5 rounded-xl bg-white/95 px-4 py-2.5 text-[#1d4332] shadow-sm backdrop-blur">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/codend-logo.svg"
            alt="Loading"
            className="h-6 w-auto max-w-[72px] object-contain"
          />
          <div className="flex items-center gap-1 text-[11px] font-medium tracking-wide">
            <Loader2 className="h-3 w-3 animate-spin" />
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
