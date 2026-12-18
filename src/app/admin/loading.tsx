export default function AdminLoading() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 pointer-events-none">
      <img
        src="/codend-icon.png"
        alt="Loading"
        className="h-12 w-12 animate-pulse object-contain drop-shadow-md"
      />
      <span className="text-xs font-medium tracking-wide text-slate-700">
        please wait...
      </span>
    </div>
  );
}
