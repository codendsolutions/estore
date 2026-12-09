export default function StorefrontLoading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 py-16">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#e6decb] border-t-[#1d4332]" />
      <p className="text-xs font-medium tracking-wider uppercase text-slate-500">
        Loading...
      </p>
    </div>
  );
}
