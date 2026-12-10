import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import type { Conflict, ConflictType } from "../types/types";
import { cellKey, employeeName, processLabel, type Lookups } from "../lib/lookups";
import { CONFLICT_GROUPS, shortMessage } from "../lib/conflicts";
import { STATUS_META } from "../lib/status";

type Props = {
  lookups: Lookups;
  gaps: Conflict[];
  schedulerConflicts: Conflict[] | null;
  dateFilter: string | null;
  onClearDate: () => void;
  disabled?: boolean;
  onSelect: (conflict: Conflict) => void;
  onAssignCover: (backupId: number, date: string, processId: number) => Promise<void>;
};

const conflictKey = (c: Conflict, i: number) => `${c.type}|${c.date}|${c.process_id ?? ""}|${c.employee_id ?? ""}|${i}`;

export function ConflictsPanel({
  lookups,
  gaps,
  schedulerConflicts,
  dateFilter,
  onClearDate,
  disabled = false,
  onSelect,
  onAssignCover,
}: Props) {
  const [typeFilter, setTypeFilter] = useState<ConflictType | null>(null);
  const [expanded, setExpanded] = useState<Set<ConflictType>>(new Set(["COVERAGE_GAP"]));
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const all = [...gaps, ...(schedulerConflicts ?? [])].filter((c) => !dateFilter || c.date === dateFilter);
    const label = (c: Conflict) => (c.process_id != null ? processLabel(lookups, c.process_id) : "");
    return new Map(
      CONFLICT_GROUPS.map((g) => [
        g.type,
        all
          .filter((c) => c.type === g.type)
          .sort((a, b) => a.date.localeCompare(b.date) || label(a).localeCompare(label(b))),
      ]),
    );
  }, [lookups, gaps, schedulerConflicts, dateFilter]);

  const notRun = (type: ConflictType) => type !== "COVERAGE_GAP" && schedulerConflicts === null;
  const count = (type: ConflictType) => (notRun(type) ? "–" : (grouped.get(type)?.length ?? 0));

  const toggleExpanded = (type: ConflictType) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });

  const assign = async (backupId: number, date: string, processId: number) => {
    setPending(`${backupId}|${date}|${processId}`);
    setError(null);
    try {
      await onAssignCover(backupId, date, processId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setPending(null);
    }
  };

  const busy = disabled || pending !== null;
  const visibleGroups = CONFLICT_GROUPS.filter((g) => !typeFilter || g.type === typeFilter);

  return (
    <div className="flex max-h-[calc(100vh-14rem)] flex-col overflow-hidden rounded-md border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">Conflicts</h2>
          {dateFilter && (
            <button
              type="button"
              onClick={onClearDate}
              className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800 hover:bg-indigo-200"
            >
              {format(parseISO(dateFilter), "EEE d MMM")} ✕
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {CONFLICT_GROUPS.map((g) => {
            const active = typeFilter === g.type;
            return (
              <button
                key={g.type}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(active ? null : g.type)}
                className={`rounded-md border px-2 py-1 text-xs font-medium ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : g.severity === "HARD"
                      ? "border-red-200 bg-red-50 text-red-800 hover:bg-red-100"
                      : "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                {g.short}: <span className="font-bold">{count(g.type)}</span>
              </button>
            );
          })}
        </div>

        {error && <p className="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>}
      </div>

      <div className="flex-1 overflow-y-auto">
        {visibleGroups.map((g) => {
          const items = grouped.get(g.type) ?? [];
          const open = typeFilter === g.type || dateFilter != null || expanded.has(g.type);

          return (
            <section key={g.type} className="border-b border-slate-100">
              <button
                type="button"
                onClick={() => toggleExpanded(g.type)}
                aria-expanded={open}
                className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-slate-800">
                  <span className={`text-slate-400 transition ${open ? "rotate-90" : ""}`}>›</span>
                  {g.title}
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      g.severity === "HARD" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {g.severity}
                  </span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {count(g.type)}
                </span>
              </button>

              {open &&
                (notRun(g.type) ? (
                  <p className="px-4 pb-3 text-xs text-slate-500">
                    Click “Generate roster” to see these. They come from the scheduler run.
                  </p>
                ) : items.length === 0 ? (
                  <p className="px-4 pb-3 text-xs text-slate-500">None</p>
                ) : (
                  <ul className="pb-2">
                    {items.map((c, i) => (
                      <li key={conflictKey(c, i)}>
                        <div
                          role="button"
                          tabIndex={0}
                          title={c.message}
                          onClick={() => onSelect(c)}
                          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(c)}
                          className="cursor-pointer px-4 py-2 hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none"
                        >
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="shrink-0 font-semibold text-slate-800">
                              {format(parseISO(c.date), "EEE d MMM")}
                            </span>
                            <span className="truncate text-slate-600">
                              {c.process_id != null
                                ? processLabel(lookups, c.process_id)
                                : c.employee_id != null
                                  ? employeeName(lookups, c.employee_id)
                                  : ""}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500">{shortMessage(c)}</p>

                          {c.type === "COVERAGE_GAP" && c.process_id != null && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1">
                              {(c.suggested_backup_ids ?? []).length === 0 ? (
                                <span className="text-xs text-red-600 italic">No trained backup</span>
                              ) : (
                                (c.suggested_backup_ids ?? []).map((id) => {
                                  const key = `${id}|${c.date}|${c.process_id}`;
                                  const status = lookups.cellByKey.get(cellKey(id, c.date))?.status;
                                  return (
                                    <button
                                      key={id}
                                      type="button"
                                      disabled={busy}
                                      title={`Assign to cover · currently ${status ? STATUS_META[status].label : "no entry"}`}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        void assign(id, c.date, c.process_id!);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {pending === key ? "Assigning…" : `+ ${employeeName(lookups, id)}`}
                                      {status && pending !== key && (
                                        <span className="text-[10px] text-indigo-400">{STATUS_META[status].short}</span>
                                      )}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ))}
            </section>
          );
        })}
      </div>

      {schedulerConflicts !== null && (
        <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
          Day-off conflicts are from the last generate; coverage gaps update live.
        </p>
      )}
    </div>
  );
}
