import type { MonthData } from "../services/rosterService";
import type { Process } from "../types/types";
import { isProcessOpen } from "../Calendar";
import type { Lookups } from "./lookups";

export type DayCoverage = { open: boolean; working: number; min: number };

export type ProcessCoverage = { process: Process; days: Map<string, DayCoverage> };

// Mirrors validateRoster's counting: regular assignees on WORK + anyone on WORK covering this process.
export function computeCoverage(
  data: MonthData,
  lookups: Lookups,
  processIds: number[],
  days: string[],
): ProcessCoverage[] {
  const holidaySet = new Set(data.holidays.map((h) => h.date));
  const workingOn = new Map<string, Set<number>>();
  const coveringOn = new Map<string, number>();

  for (const e of data.entries) {
    if (e.status !== "WORK") continue;
    const set = workingOn.get(e.date) ?? new Set<number>();
    set.add(e.employee_id);
    workingOn.set(e.date, set);
    if (e.cover_process_id != null) {
      const k = `${e.cover_process_id}|${e.date}`;
      coveringOn.set(k, (coveringOn.get(k) ?? 0) + 1);
    }
  }

  return processIds.flatMap((pid) => {
    const process = lookups.processById.get(pid);
    if (!process) return [];

    const regulars = data.assignments
      .filter((a) => a.process_id === pid && !a.is_backup)
      .map((a) => a.employee_id);

    const byDay = new Map<string, DayCoverage>();
    for (const day of days) {
      const open = isProcessOpen(process, day, holidaySet);
      const working = open
        ? regulars.filter((id) => workingOn.get(day)?.has(id)).length + (coveringOn.get(`${pid}|${day}`) ?? 0)
        : 0;
      byDay.set(day, { open, working, min: process.min_staff });
    }
    return [{ process, days: byDay }];
  });
}
