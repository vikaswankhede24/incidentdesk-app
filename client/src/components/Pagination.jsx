import { Link } from "react-router-dom";

export function Pagination({
  page,
  pages,
  total,
  pageSize,
  extraQuery = "",
  noun = "incidents",
}) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const q = extraQuery ? `&${extraQuery}` : "";

  return (
    <div className="flex items-center justify-between border-t border-slate-100 p-4">
      <span className="text-xs text-slate-500">
        Showing {start}-{end} of {total} {noun}
      </span>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            to={`?page=${page - 1}${q}`}
            className="rounded border border-slate-200 px-3 py-1 text-xs text-slate-500 hover:bg-slate-50"
          >
            Previous
          </Link>
        ) : (
          <span className="rounded border border-slate-200 px-3 py-1 text-xs text-slate-300">
            Previous
          </span>
        )}
        {Array.from({ length: Math.min(pages, 3) }, (_, i) => i + 1).map((n) => (
          <Link
            key={n}
            to={`?page=${n}${q}`}
            className={`rounded border px-3 py-1 text-xs ${
              n === page
                ? "border-slate-200 bg-slate-50 font-medium text-slate-900"
                : "border-slate-200 text-slate-500 hover:bg-slate-50"
            }`}
          >
            {n}
          </Link>
        ))}
        {page < pages ? (
          <Link
            to={`?page=${page + 1}${q}`}
            className="rounded border border-slate-200 px-3 py-1 text-xs text-slate-500 hover:bg-slate-50"
          >
            Next
          </Link>
        ) : (
          <span className="rounded border border-slate-200 px-3 py-1 text-xs text-slate-300">
            Next
          </span>
        )}
      </div>
    </div>
  );
}
