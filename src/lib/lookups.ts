import type { MonthData } from "../services/rosterService";
import type { Brand, Employee, Pod, Process, RosterEntry } from "../types/types";

export type Lookups = {
  employeeById: Map<number, Employee>;
  processById: Map<number, Process>;
  brandById: Map<number, Brand>;
  podById: Map<number, Pod>;
  holidayByDate: Map<string, string>;
  cellByKey: Map<string, RosterEntry>;
};

export const cellKey = (employeeId: number, date: string) => `${employeeId}|${date}`;

export function buildLookups(data: MonthData): Lookups {
  return {
    employeeById: new Map(data.employees.map((e) => [e.id, e])),
    processById: new Map(data.processes.map((p) => [p.id, p])),
    brandById: new Map(data.brands.map((b) => [b.id, b])),
    podById: new Map(data.pods.map((p) => [p.id, p])),
    holidayByDate: new Map(data.holidays.map((h) => [h.date, h.name])),
    cellByKey: new Map(data.entries.map((e) => [cellKey(e.employee_id, e.date), e])),
  };
}

export function processLabel(lookups: Lookups, processId: number): string {
  const process = lookups.processById.get(processId);
  if (!process) return `Process #${processId}`;
  return `${lookups.brandById.get(process.brand_id)?.name ?? "?"} · ${process.name}`;
}

export function employeeName(lookups: Lookups, employeeId: number): string {
  return lookups.employeeById.get(employeeId)?.name ?? `#${employeeId}`;
}

export function podName(lookups: Lookups, podId: number | null): string {
  if (podId == null) return "No pod";
  return lookups.podById.get(podId)?.name ?? "—";
}
