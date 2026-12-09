import { supabase } from "../lib/supabase";
import { getMonthDays } from "../Calendar";
import { generateRoster } from "../generate";
import { validateRoster } from "../validate";
import type {
  Pod,
  Brand,
  Employee,
  Process,
  Assignment,
  Holiday,
  Leave,
  LeaveType,
  RosterEntry,
  RosterResult,
  RosterStatus,
  Conflict,
} from "../types/types";

export type MonthData = {
  pods: Pod[];
  brands: Brand[];
  employees: Employee[];
  processes: Process[];
  assignments: Assignment[];
  holidays: Holiday[];
  leaves: Leave[];
  entries: RosterEntry[];
};

function monthRange(month: string): [string, string] {
  const days = getMonthDays(month);
  return [days[0], days[days.length - 1]];
}

function check<T>(result: { data: T | null; error: { message: string } | null }, what: string): T {
  if (result.error) throw new Error(`Could not load ${what}: ${result.error.message}`);
  return result.data as T;
}






async function fetchAllEntries(from: string, to: string): Promise<RosterEntry[]> {
  const pageSize = 1000;
  const all: RosterEntry[] = [];

  for (let start = 0; ; start += pageSize) {
    const res = await supabase
      .from("roster_entries")
      .select("*")
      .gte("date", from)
      .lte("date", to)
      .order("id")
      .range(start, start + pageSize - 1);

    const rows = check(res, "roster");
    all.push(...rows);
    if (rows.length < pageSize) break;   // last page
  }

  return all;
}

export async function loadMonth(month: string): Promise<MonthData> {
  const [from, to] = monthRange(month);

  const [pods, brands, employees, processes, assignments, holidays, leaves] =
    await Promise.all([
      supabase.from("pods").select("*").order("name"),
      supabase.from("brands").select("*").order("name"),
      supabase.from("employees").select("*").order("name"),
      supabase.from("processes").select("*"),
      supabase.from("assignments").select("*"),
      supabase.from("holidays").select("*").order("date"),
      supabase.from("leaves").select("*").gte("date", from).lte("date", to),
    
    ]);
    const entries = await fetchAllEntries(from, to);
    
  return {
    pods: check(pods, "pods"),
    brands: check(brands, "brands"),
    employees: check(employees, "employees"),
    processes: check(processes, "processes"),
    assignments: check(assignments, "assignments"),
    holidays: check(holidays, "holidays"),
    leaves: check(leaves, "leaves"),
    entries
  };
}

export async function generateAndSave(month: string): Promise<Conflict[]> {
  const data = await loadMonth(month);
  const [from, to] = monthRange(month);

  const result: RosterResult = generateRoster({
    month,
    employees: data.employees,
    processes: data.processes,
    assignments: data.assignments,
    holidays: data.holidays,
    leaves: data.leaves,
    manualEntries: data.entries.filter((e) => e.is_manual),
  });

  const del = await supabase
    .from("roster_entries")
    .delete()
    .gte("date", from)
    .lte("date", to)
    .eq("is_manual", false);
  if (del.error) throw new Error(`Could not clear old roster: ${del.error.message}`);

  const rows = result.entries
    .filter((e) => !e.is_manual)
    .map(({ employee_id, date, status, is_manual, cover_process_id, note }) => ({
      employee_id,
      date,
      status,
      is_manual,
      cover_process_id,
      note,
    }));
  const ins = await supabase.from("roster_entries") .upsert(rows, { onConflict: "employee_id,date" });
  if (ins.error) throw new Error(`Could not save roster: ${ins.error.message}`);

  return result.conflicts;
}

export function findGaps(month: string, data: MonthData): Conflict[] {
  return validateRoster({
    month,
    processes: data.processes,
    assignments: data.assignments,
    holidays: data.holidays,
    entries: data.entries,
  });
}

export async function addLeave(
  employeeId: number,
  date: string,
  type: LeaveType = "LEAVE",
  reason: string | null = null,
): Promise<void> {
  const res = await supabase
    .from("leaves")
    .upsert(
      { employee_id: employeeId, date, type, status: "APPROVED", reason },
      { onConflict: "employee_id,date" },
    );
  if (res.error) throw new Error(`Could not add leave: ${res.error.message}`);
}

export async function setCell(
  employeeId: number,
  date: string,
  status: RosterStatus,
  coverProcessId: number | null = null,
  note: string | null = null,
): Promise<void> {
  const res = await supabase
    .from("roster_entries")
    .upsert(
      {
        employee_id: employeeId,
        date,
        status,
        is_manual: true,
        cover_process_id: coverProcessId,
        note,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "employee_id,date" },
    );
  if (res.error) throw new Error(`Could not save change: ${res.error.message}`);
}
