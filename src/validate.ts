import { getMonthDays, isProcessOpen } from "./Calendar";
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
} from "./types";



export type ValidateInput = {
 processes:Process[]
month:string;
holidays:Holiday[];
entries:RosterEntry[];
assignments: Assignment[];
}

  const key = (employeeId: number, date: string) => `${employeeId}|${date}`;

export function validateRoster(input:ValidateInput):Conflict[]{
    const { processes, month, holidays, entries, assignments} = input;
  
    const days = getMonthDays(month);
      const holidaySet = new Set(holidays.map((h) => h.date));

const cellMap = new Map<string,RosterEntry>();
for(const e of entries){
    cellMap.set(key(e.employee_id, e.date),e);
}
const processEmployees = new Map<number, number[]>();
const processBackups = new Map<number, number[]>();

for (const a of assignments) {
  if (a.is_backup) {
    const b = processBackups.get(a.process_id) ?? [];
    b.push(a.employee_id);
    processBackups.set(a.process_id, b);
    continue;
  }

  const ids = processEmployees.get(a.process_id) ?? [];
  ids.push(a.employee_id);
  processEmployees.set(a.process_id, ids);
}

const conflicts: Conflict[] = [];




for (const p of processes) {
  for (const day of days) {
    if (!isProcessOpen(p, day, holidaySet)) continue;

    let count = 0;


    const people = processEmployees.get(p.id) ?? [];
    for (const pe of people) {
      const cell = cellMap.get(key(pe, day));
      if (cell?.status === "WORK") count++;
    }


    for (const e of entries) {
      if (e.date === day && e.status === "WORK" && e.cover_process_id === p.id) count++;
    }

    if (count < p.min_staff) {
        const backups = processBackups.get(p.id) ?? [];
        const available = backups.filter((id) =>{
            const s = cellMap.get(key(id, day))?.status;
           return s !== "LEAVE" && s !== "COMP_OFF";
        })
      conflicts.push({
        type: "COVERAGE_GAP",
        severity: "HARD",
        date: day,
        process_id: p.id,
        message: `${p.name} has ${count} of ${p.min_staff} required staff on ${day}.`,
        suggested_backup_ids: available,
      });
    }
  }
}












return conflicts;

}