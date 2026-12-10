import type { MonthData } from "../services/rosterService";
import type { Employee } from "../types/types";
import { podName, type Lookups } from "./lookups";

export type ViewMode = "COMPANY" | "POD" | "BRAND" | "PROCESS" | "EMPLOYEE";

export type Filter = { view: ViewMode; id: number | null };

export type FilterOption = { id: number; label: string; group?: string };

export const VIEW_LABELS: Record<ViewMode, string> = {
  COMPANY: "Company",
  POD: "Pod",
  BRAND: "Brand",
  PROCESS: "Process",
  EMPLOYEE: "Employee",
};

export function getFilterOptions(data: MonthData, lookups: Lookups, view: ViewMode): FilterOption[] {
  const byLabel = (a: FilterOption, b: FilterOption) =>
    (a.group ?? "").localeCompare(b.group ?? "") || a.label.localeCompare(b.label);

  switch (view) {
    case "COMPANY":
      return [];
    case "POD":
      return data.pods.map((p) => ({ id: p.id, label: p.name })).sort(byLabel);
    case "BRAND":
      return data.brands.map((b) => ({ id: b.id, label: b.name })).sort(byLabel);
    case "PROCESS":
      return data.processes
        .map((p) => ({ id: p.id, label: p.name, group: lookups.brandById.get(p.brand_id)?.name ?? "?" }))
        .sort(byLabel);
    case "EMPLOYEE":
      return activeEmployees(data)
        .map((e) => ({ id: e.id, label: e.name, group: podName(lookups, e.pod_id) }))
        .sort(byLabel);
  }
}

function activeEmployees(data: MonthData): Employee[] {
  return data.employees.filter((e) => e.is_active);
}

function regularEmployeeIds(data: MonthData, processIds: Set<number>): Set<number> {
  return new Set(
    data.assignments
      .filter((a) => !a.is_backup && processIds.has(a.process_id))
      .map((a) => a.employee_id),
  );
}

export function filterEmployees(data: MonthData, filter: Filter): Employee[] {
  const employees = activeEmployees(data);
  const { view, id } = filter;
  if (view === "COMPANY" || id == null) return employees;

  switch (view) {
    case "POD":
      return employees.filter((e) => e.pod_id === id);
    case "BRAND": {
      const processIds = new Set(data.processes.filter((p) => p.brand_id === id).map((p) => p.id));
      const ids = regularEmployeeIds(data, processIds);
      return employees.filter((e) => ids.has(e.id));
    }
    case "PROCESS": {
      const ids = regularEmployeeIds(data, new Set([id]));
      return employees.filter((e) => ids.has(e.id));
    }
    case "EMPLOYEE":
      return employees.filter((e) => e.id === id);
  }
}

export function resolveFilter(data: MonthData, lookups: Lookups, filter: Filter): Filter {
  if (filter.view === "COMPANY") return { view: "COMPANY", id: null };
  const options = getFilterOptions(data, lookups, filter.view);
  if (options.some((o) => o.id === filter.id)) return filter;
  return { view: filter.view, id: options[0]?.id ?? null };
}
