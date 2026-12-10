import { useMemo, useRef, useState } from "react";
import { AddLeaveForm } from "./components/AddLeaveForm";
import { ConflictsPanel } from "./components/ConflictsPanel";
import { Filters } from "./components/Filters";
import { Header } from "./components/Header";
import { RosterGrid, type RosterGridHandle } from "./components/RosterGrid";
import { useRoster } from "./hooks/useRoster";
import { filterEmployees, resolveFilter, type Filter } from "./lib/filters";

export default function App() {
  const roster = useRoster("2027-01");
  const { month, data, lookups, gaps, schedulerConflicts, loading, generating, error } = roster;
  const [rawFilter, setFilter] = useState<Filter>({ view: "COMPANY", id: null });
  const gridRef = useRef<RosterGridHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [rawDateFilter, setDateFilter] = useState<string | null>(null);
  const dateFilter = rawDateFilter?.startsWith(month) ? rawDateFilter : null;

  const toggleDay = (date: string) => {
    const next = date === dateFilter ? null : date;
    setDateFilter(next);
    if (next) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const filter = useMemo(
    () => (data && lookups ? resolveFilter(data, lookups, rawFilter) : rawFilter),
    [data, lookups, rawFilter],
  );
  const employees = useMemo(() => (data ? filterEmployees(data, filter) : []), [data, filter]);
  const coverageProcessIds = useMemo(() => {
    if (!data || filter.id == null) return [];
    if (filter.view === "PROCESS") return [filter.id];
    if (filter.view === "BRAND")
      return data.processes
        .filter((p) => p.brand_id === filter.id)
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => p.id);
    return [];
  }, [data, filter]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        month={month}
        onMonthChange={roster.setMonth}
        onGenerate={roster.generate}
        loading={loading}
        generating={generating}
      />

      <main className="p-6">
        {error && (
          <div className="mb-4 flex items-start justify-between gap-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{error}</span>
            <div className="flex shrink-0 gap-3">
              <button type="button" onClick={roster.reload} className="font-medium underline">
                Retry
              </button>
              <button type="button" onClick={roster.clearError} aria-label="Dismiss">
                ✕
              </button>
            </div>
          </div>
        )}

        {!data && loading && <p className="text-slate-500">Loading {month}…</p>}

        {data && lookups && (
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              <div className="mb-4">
                <Filters
                  data={data}
                  lookups={lookups}
                  filter={filter}
                  onChange={setFilter}
                  employeeCount={employees.length}
                />
              </div>
              <RosterGrid
                ref={gridRef}
                month={month}
                data={data}
                lookups={lookups}
                employees={employees}
                gaps={gaps}
                coverageProcessIds={coverageProcessIds}
                selectedDate={dateFilter}
                onDayClick={toggleDay}
                disabled={generating}
                onSaveCell={(c) => roster.setCell(c.employeeId, c.date, c.status, c.coverProcessId, c.note)}
              />
            </div>

            <aside className="flex shrink-0 flex-col gap-4 xl:mt-12 xl:w-96">
              <AddLeaveForm
                key={month}
                month={month}
                data={data}
                lookups={lookups}
                disabled={generating}
                onSubmit={roster.addLeave}
              />
              <div ref={panelRef} className="scroll-mt-4">
                <ConflictsPanel
                  lookups={lookups}
                  gaps={gaps}
                  schedulerConflicts={schedulerConflicts}
                  dateFilter={dateFilter}
                  onClearDate={() => setDateFilter(null)}
                  disabled={generating}
                  onSelect={(c) => gridRef.current?.scrollToDate(c.date, c.employee_id)}
                  onAssignCover={(backupId, date, processId) =>
                    roster.setCell(backupId, date, "WORK", processId, "Covering gap")
                  }
                />
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
