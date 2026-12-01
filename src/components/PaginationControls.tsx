import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationControlsProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  basePath: string;
  queryParams?: Record<string, string | number | undefined>;
  itemLabel?: string;
  pageSizeOptions?: number[];
}

export function buildPageUrl(
  basePath: string,
  page: number,
  limit: number,
  queryParams?: Record<string, string | number | undefined>
): string {
  const params = new URLSearchParams();
  if (queryParams) {
    for (const [k, v] of Object.entries(queryParams)) {
      if (v !== undefined && v !== "" && v !== "all") {
        params.set(k, String(v));
      }
    }
  }
  params.set("page", String(page));
  params.set("limit", String(limit));
  return `${basePath}?${params.toString()}`;
}

function getPageNumbers(current: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export function PaginationControls({
  page,
  limit,
  total,
  totalPages,
  basePath,
  queryParams,
  itemLabel = "items",
  pageSizeOptions,
}: PaginationControlsProps) {
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);
  const pages = getPageNumbers(page, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 sm:flex-row">
      <div className="flex items-center gap-3">
        <span>
          Showing <strong className="font-semibold text-slate-900">{startItem}</strong>–
          <strong className="font-semibold text-slate-900">{endItem}</strong> of{" "}
          <strong className="font-semibold text-slate-900">{total}</strong> {itemLabel}
        </span>

        {pageSizeOptions && pageSizeOptions.length > 0 && (
          <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
            <span className="text-slate-500">Rows:</span>
            {pageSizeOptions.map((size) => (
              <Link
                key={size}
                href={buildPageUrl(basePath, 1, size, queryParams)}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  limit === size
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {size}
              </Link>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          {page > 1 ? (
            <Link
              href={buildPageUrl(basePath, page - 1, limit, queryParams)}
              rel="prev"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Link>
          ) : (
            <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-400">
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </span>
          )}

          <div className="hidden items-center gap-1 sm:flex">
            {pages.map((p, idx) =>
              p === "ellipsis" ? (
                <span key={`el-${idx}`} className="px-2 py-1 text-slate-400">
                  ...
                </span>
              ) : (
                <Link
                  key={p}
                  href={buildPageUrl(basePath, p, limit, queryParams)}
                  aria-current={p === page ? "page" : undefined}
                  className={`min-w-[30px] rounded-md px-2.5 py-1.5 text-center font-medium transition ${
                    p === page
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </Link>
              )
            )}
          </div>

          {page < totalPages ? (
            <Link
              href={buildPageUrl(basePath, page + 1, limit, queryParams)}
              rel="next"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-400">
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          )}
        </nav>
      )}
    </div>
  );
}
