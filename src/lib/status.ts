import type { RosterStatus } from "../types/types";

export const STATUSES: RosterStatus[] = ["WORK", "WEEK_OFF", "LEAVE", "COMP_OFF", "HOLIDAY"];

export const STATUS_META: Record<RosterStatus, { short: string; label: string; cell: string }> = {
  WORK: { short: "W", label: "Work", cell: "bg-green-100 text-green-800" },
  WEEK_OFF: { short: "OFF", label: "Week off", cell: "bg-slate-200 text-slate-600" },
  LEAVE: { short: "L", label: "Leave", cell: "bg-amber-200 text-amber-900" },
  COMP_OFF: { short: "CO", label: "Comp-off", cell: "bg-purple-200 text-purple-900" },
  HOLIDAY: { short: "H", label: "Holiday", cell: "bg-blue-200 text-blue-900" },
};
