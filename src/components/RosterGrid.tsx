import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import { format, parseISO } from "date-fns";
import type { MonthData } from "../services/rosterService";
import type { Conflict, Employee, RosterEntry } from "../types/types";
import { cellKey, podName, processLabel, type Lookups } from "../lib/lookups";
import { getDayOfWeek, getMonthDays } from "../Calendar";
import { STATUS_META } from "../lib/status";
import { computeCoverage } from "../lib/coverage";
import { CellEditor, type CellEdit } from "./CellEditor";
import { CoverageRow } from "./CoverageRow";
import { Legend } from "./Legend";

type Props = {
  month: string;
  data: MonthData;
  lookups: Lookups;
  employees: Employee[];
  gaps: Conflict[];
  coverageProcessIds?: number[];
  selectedDate?: string | null;
  onDayClick?: (date: string) => void;
  disabled?: boolean;
  onSaveCell: (edit: CellEdit) => Promise<void>;
  ref?: Ref<RosterGridHandle>;
};

export type RosterGridHandle = { scrollToDate: (date: string, employeeId?: number) => void };

type Flash = { date: string; employeeId?: number; n: number };

type OpenCell = { employee: Employee; date: string; entry?: RosterEntry; anchor: DOMRect };

export function RosterGrid({
  month,
  data,
  lookups,
  employees,
  gaps,
  coverageProcessIds = [],
  selectedDate = null,
  onDayClick,
  disabled = false,
  onSaveCell,
  ref,
}: Props) {
  const [open, setOpen] = useState<OpenCell | null>(null);
  const [flash, setFlash] = useState<Flash | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const flashCount = useRef(0);

  useImperativeHandle(ref, () => ({
    scrollToDate(date, employeeId) {
      const container = scrollRef.current;
      const column = container?.querySelector<HTMLElement>(`th[data-date="${date}"]`);
      if (!container || !column) return;
      setOpen(null);

      const box = container.getBoundingClientRect();
      const stickyWidth = container.querySelector<HTMLElement>("th[data-corner]")?.offsetWidth ?? 0;
      const colBox = column.getBoundingClientRect();
      const left = colBox.left - box.left - stickyWidth - (box.width - stickyWidth - colBox.width) / 2;

      const row = employeeId != null ? container.querySelector<HTMLElement>(`tr[data-employee="${employeeId}"]`) : null;
      const headerHeight = column.offsetHeight;
      const top = row ? row.getBoundingClientRect().top - box.top - headerHeight - 8 : 0;

      container.scrollBy({ left, top, behavior: "smooth" });
      container.scrollIntoView({ block: "nearest", behavior: "smooth" });
      setFlash({ date, employeeId, n: ++flashCount.current });
    },
  }));

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), 1800);
    return () => clearTimeout(t);
  }, [flash]);

  const days = useMemo(() => getMonthDays(month), [month]);

  const gapsByDate = useMemo(() => {
    const counts = new Map<string, number>();
    for (const g of gaps) counts.set(g.date, (counts.get(g.date) ?? 0) + 1);
    return counts;
  }, [gaps]);

  const coverage = useMemo(
    () => computeCoverage(data, lookups, coverageProcessIds, days),
    [data, lookups, coverageProcessIds, days],
  );

  if (employees.length === 0 && coverage.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        No employees match this filter.
      </div>
    );
  }

  return (
    <>
      <div
        ref={scrollRef}
        className="max-h-[calc(100vh-14rem)] overflow-auto rounded-md border border-slate-200 bg-white"
        onScroll={() => open && setOpen(null)}
      >
        <table className="border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th data-corner className="sticky top-0 left-0 z-30 min-w-48 border-r border-b border-slate-200 bg-slate-100 px-3 py-2 text-left font-semibold text-slate-700">
                Employee
              </th>
              {days.map((day) => {
                const gapCount = gapsByDate.get(day) ?? 0;
                const holiday = lookups.holidayByDate.get(day);
                const isSunday = getDayOfWeek(day) === 0;
                const title = [
                  format(parseISO(day), "EEE d MMM"),
                  holiday && `Holiday: ${holiday}`,
                  gapCount > 0 && `${gapCount} coverage gap${gapCount === 1 ? "" : "s"}`,
                ]
                  .filter(Boolean)
                  .join("\n");

                return (
                  <th
                    key={day}
                    data-date={day}
                    title={title}
                    className={`sticky top-0 z-20 min-w-11 border-b border-slate-200 px-1 py-1 text-center font-medium transition-shadow ${
                      flash?.date === day ? "shadow-[inset_0_-3px_0_0_var(--color-indigo-600)]" : ""
                    } ${
                      gapCount > 0
                        ? "bg-red-200 text-red-900"
                        : isSunday
                          ? "bg-slate-200 text-slate-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {gapCount > 0 && onDayClick ? (
                      <button
                        type="button"
                        onClick={() => onDayClick(day)}
                        aria-pressed={selectedDate === day}
                        className={`w-full rounded hover:bg-red-300 ${
                          selectedDate === day ? "bg-red-600 text-white hover:bg-red-700" : ""
                        }`}
                      >
                        <DayLabel day={day} holiday={!!holiday} />
                      </button>
                    ) : (
                      <DayLabel day={day} holiday={!!holiday} />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {employees.length === 0 && (
              <tr>
                <td colSpan={days.length + 1} className="px-3 py-4 text-sm text-slate-500">
                  No employees have a regular assignment here.
                </td>
              </tr>
            )}
            {employees.map((emp) => (
              <tr key={emp.id} data-employee={emp.id}>
                <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-white px-3 py-1.5 text-left font-normal">
                  <div className="font-medium text-slate-900">{emp.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {podName(lookups, emp.pod_id)}
                  </div>
                </th>

                {days.map((day) => {
                  const entry = lookups.cellByKey.get(cellKey(emp.id, day));
                  const meta = entry ? STATUS_META[entry.status] : null;
                  const hasGap = gapsByDate.has(day);
                  const isOpen = open?.employee.id === emp.id && open.date === day;
                  const isFlash =
                    flash?.date === day && (flash.employeeId == null || flash.employeeId === emp.id);

                  return (
                    <td
                      key={day}
                      className={`border-b border-slate-100 p-0.5 transition-colors ${
                        isFlash ? "bg-indigo-200" : hasGap ? "bg-red-50" : ""
                      }`}
                    >
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={(e) =>
                          setOpen({ employee: emp, date: day, entry, anchor: e.currentTarget.getBoundingClientRect() })
                        }
                        title={[
                          meta?.label ?? "No entry",
                          entry?.is_manual && "Manual edit",
                          entry?.note && `Note: ${entry.note}`,
                        ]
                          .filter(Boolean)
                          .join("\n")}
                        className={`relative flex h-8 w-full items-center justify-center rounded font-semibold enabled:hover:ring-2 enabled:hover:ring-indigo-400 disabled:cursor-wait ${
                          meta ? meta.cell : "bg-white text-slate-300"
                        } ${hasGap ? "ring-1 ring-red-300" : ""} ${isOpen ? "ring-2 ring-indigo-600" : ""}`}
                      >
                        {meta?.short ?? "–"}
                        {entry?.is_manual && (
                          <span className="absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full bg-indigo-600" />
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>

          {coverage.length > 0 && (
            <tfoot>
              <tr>
                <th
                  colSpan={days.length + 1}
                  className="border-t-2 border-b border-slate-300 bg-slate-50 px-3 py-1.5 text-left text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
                >
                  <span className="sticky left-3">Coverage (working / min staff)</span>
                </th>
              </tr>
              {coverage.map((c) => (
                <CoverageRow key={c.process.id} label={processLabel(lookups, c.process.id)} days={days} coverage={c} />
              ))}
            </tfoot>
          )}
        </table>
      </div>

      <Legend />

      {open && !disabled && (
        <CellEditor
          key={cellKey(open.employee.id, open.date)}
          data={data}
          lookups={lookups}
          employee={open.employee}
          date={open.date}
          entry={open.entry}
          anchor={open.anchor}
          onClose={() => setOpen(null)}
          onSave={async (edit) => {
            await onSaveCell(edit);
            setOpen(null);
          }}
        />
      )}
    </>
  );
}

function DayLabel({ day, holiday }: { day: string; holiday: boolean }) {
  return (
    <>
      <div className="text-sm leading-tight">{format(parseISO(day), "d")}</div>
      <div className="text-[10px] leading-tight opacity-70">
        {format(parseISO(day), "EEEEE")}
        {holiday && " •"}
      </div>
    </>
  );
}
