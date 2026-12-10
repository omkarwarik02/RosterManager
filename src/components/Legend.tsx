import { STATUS_META, STATUSES } from "../lib/status";

export function Legend() {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
      {STATUSES.map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span
            className={`inline-flex h-5 min-w-7 items-center justify-center rounded px-1 text-[10px] font-semibold ${STATUS_META[s].cell}`}
          >
            {STATUS_META[s].short}
          </span>
          {STATUS_META[s].label}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-600" />
        Manual edit
      </span>
      <span className="flex items-center gap-1.5">
        <span className="inline-block h-5 w-5 rounded bg-red-200" />
        Day with a coverage gap (click the date to see its conflicts)
      </span>
    </div>
  );
}
