export default function AdminLoading() {
  return (
    <div className="flex min-h-screen bg-[#f8fafc]">
      <aside className="hidden w-60 shrink-0 bg-[#0f172a] lg:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-14 border-b border-slate-200 bg-white" />
        <div className="mx-auto w-full max-w-[1600px] space-y-4 p-4 sm:p-5 animate-pulse">
          <div className="h-7 w-48 rounded bg-slate-200" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="h-20 rounded-lg bg-slate-200/80" />
            <div className="h-20 rounded-lg bg-slate-200/80" />
            <div className="h-20 rounded-lg bg-slate-200/80" />
            <div className="h-20 rounded-lg bg-slate-200/80" />
          </div>
          <div className="h-80 rounded-lg bg-slate-200/70" />
        </div>
      </div>
    </div>
  );
}
