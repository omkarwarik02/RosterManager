import {
  type Employee,
  type Process,
  type Assignment,
  type Holiday,
  type Leave,
  type RosterEntry,
  type Conflict,
  type RosterResult,
  type RosterStatus,
} from "./types/types";
import {
  getDayOfWeek,
  getMonthDays,
  getWeeks,
  isProcessOpen,
} from "./Calendar";

export type ScheduleInput = {
  month: string;
  employees: Employee[];
  processes: Process[];
  assignments: Assignment[];
  holidays: Holiday[];
  leaves: Leave[];
  manualEntries: RosterEntry[];
};

const makeEntry = (
  employeeId: number,
  date: string,
  status: RosterStatus,
): RosterEntry => ({
  employee_id: employeeId,
  date,
  status,
  is_manual: false,
  cover_process_id: null,
  note: null,
});

const key = (employeeId: number, date: string) => `${employeeId}|${date}`;

export function generateRoster(input: ScheduleInput): RosterResult {
  const {
    month,
    employees,
    processes,
    assignments,
    holidays,
    leaves,
    manualEntries,
  } = input;

  const days = getMonthDays(month);
  const weeks = getWeeks(days);

  const holidaySet = new Set(holidays.map((h) => h.date));

  const processById = new Map<number, Process>();
  for (const p of processes) {
    processById.set(p.id, p);
  }

  const employeeProcesses = new Map<number, Process[]>();
  const processEmployees = new Map<number, number[]>();
  for (const a of assignments) {
    if (a.is_backup) continue;
    const process = processById.get(a.process_id);
    if (!process) continue;
    const list = employeeProcesses.get(a.employee_id) ?? [];
    list.push(process);
    employeeProcesses.set(a.employee_id, list);
    const ids = processEmployees.get(a.process_id) ?? [];
    ids.push(a.employee_id);
    processEmployees.set(a.process_id, ids);
  }

  const approvedLeaves = new Map<string, Leave>();
  for (const l of leaves) {
    if (l.status !== "APPROVED") continue;

    approvedLeaves.set(key(l.employee_id, l.date), l);
  }

  const manualMap = new Map<string, RosterEntry>();
  for (const m of manualEntries) {
    manualMap.set(key(m.employee_id, m.date), m);
  }

  const grid = new Map<string, RosterEntry>();
  const conflicts: Conflict[] = [];
  const activeEmployees = employees.filter((e) => e.is_active);

  for (const emp of activeEmployees) {
    const myProcesses = employeeProcesses.get(emp.id) ?? [];

    for (const date of days) {
      const k = key(emp.id, date);

      const manual = manualMap.get(k);
      if (manual) {
        grid.set(k, manual);
        continue;
      }

      const Leave = approvedLeaves.get(k);
      if (Leave) {
        grid.set(k, makeEntry(emp.id, date, Leave.type));
        continue;
      }

      if (myProcesses.length === 0) {
        grid.set(k, makeEntry(emp.id, date, "WORK"));
        continue;
      }
      const anyOpen = myProcesses.some((p) =>
        isProcessOpen(p, date, holidaySet),
      );
      if (!anyOpen) {
        const status = holidaySet.has(date) ? "HOLIDAY" : "WEEK_OFF";
        grid.set(k, makeEntry(emp.id, date, status));
        continue;
      }

      grid.set(k, makeEntry(emp.id, date, "WORK"));
    }
  }

  const countWorking = (processId: number, date: string): number => {
    let count = 0;

    for (const empId of processEmployees.get(processId) ?? []) {
      if (grid.get(key(empId, date))?.status === "WORK") count++;
    }

    for (const emp of activeEmployees) {
      const cell = grid.get(key(emp.id, date));
      if (cell?.status === "WORK" && cell.cover_process_id === processId)
        count++;
    }
    return count;
  };

  const isSafeOff = (emp: Employee, date: string): boolean => {
    const myProcesses = employeeProcesses.get(emp.id) ?? [];

    for (const p of myProcesses) {
      if (!isProcessOpen(p, date, holidaySet)) continue;
      if (countWorking(p.id, date) - 1 < p.min_staff) return false;
    }

    return true;
  };

  for (const week of weeks) {
    if (week.length < 4) continue;

    const needing = activeEmployees.filter((emp) => {
      const myProcesses = employeeProcesses.get(emp.id) ?? [];
      if (myProcesses.length === 0) return false;

      const offs = week.filter(
        (d) => grid.get(key(emp.id, d))?.status === "WEEK_OFF",
      ).length;

      return offs < emp.offs_per_week;
    });

    const candidates = (emp: Employee): string[] =>
      week.filter((d) => {
        const cell = grid.get(key(emp.id, d));
        return cell?.status === "WORK" && !cell.is_manual;
      });

    const safeCount = (emp: Employee): number =>
      candidates(emp).filter((d) => isSafeOff(emp, d)).length;

    needing.sort((a, b) => safeCount(a) - safeCount(b));

    for (const emp of needing) {
      const options = candidates(emp);
      if (options.length === 0) continue;

      const preferred = options.filter((d) =>
        emp.preferred_off_days.includes(getDayOfWeek(d)),
      );

      const safePreferred = preferred.find((d) => isSafeOff(emp, d));
      const safeAny = options.find((d) => isSafeOff(emp, d));

      let chosen: string;

      if (safePreferred) {
        chosen = safePreferred;
      } else if (safeAny) {
        chosen = safeAny;
        if (preferred.length > 0) {
          conflicts.push({
            type: "PREFERENCE_BROKEN",
            severity: "SOFT",
            date: chosen,
            employee_id: emp.id,
            message: `${emp.name} didn't get their preferred day off; given ${chosen} instead.`,
          });
        }
      } else {
        chosen = preferred[0] ?? options[0];
        conflicts.push({
          type: "NO_SAFE_OFF",
          severity: "HARD",
          date: chosen,
          employee_id: emp.id,
          message: `${emp.name} has no safe day off this week; their processes need a backup on ${chosen}.`,
        });
      }
        grid.set(key(emp.id, chosen), makeEntry(emp.id, chosen,"WEEK_OFF" ));
    }
  }

  return { entries: [...grid.values()], conflicts };
}
