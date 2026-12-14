export default function StorefrontLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 py-16">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-[#e6decb] border-t-[#1d4332]" />
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#faf7f2] shadow-xs">
          <svg viewBox="0 0 40 22" className="h-4 w-7" aria-hidden="true">
            <path d="M20 19C16 11 9 6 2 7c3 7 10 12 18 12Z" fill="#1d4332" />
            <path d="M20 19C24 11 31 6 38 7c-3 7-10 12-18 12Z" fill="#c5a869" />
          </svg>
        </div>
      </div>
      <p className="text-xs font-medium tracking-[0.18em] uppercase text-slate-600">
        Please wait...
      </p>
    </div>
  );
}
