import { useState, type FormEvent } from "react";
import type { MonthData } from "../services/rosterService";
import type { LeaveType } from "../types/types";
import type { LeaveResult } from "../hooks/useRoster";
import { getMonthDays } from "../Calendar";
import { getFilterOptions } from "../lib/filters";
import type { Lookups } from "../lib/lookups";

type Props = {
  month: string;
  data: MonthData;
  lookups: Lookups;
  disabled?: boolean;
  onSubmit: (employeeId: number, date: string, type: LeaveType, reason: string | null) => Promise<LeaveResult>;
};

const inputClass = "mt-1 block w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm";

function summarize(r: LeaveResult): string {
  const parts = [`${r.newGaps} new coverage gap${r.newGaps === 1 ? "" : "s"}`];
  if (r.resolvedGaps > 0) parts.push(`${r.resolvedGaps} resolved`);
  parts.push(`${r.totalGaps} total`);
  return parts.join(" · ");
}

export function AddLeaveForm({ month, data, lookups, disabled = false, onSubmit }: Props) {
  const days = getMonthDays(month);
  const employees = getFilterOptions(data, lookups, "EMPLOYEE");
  const groups = [...new Set(employees.map((e) => e.group))];

  const [employeeId, setEmployeeId] = useState<number | "">("");
  const [date, setDate] = useState("");
  const [type, setType] = useState<LeaveType>("LEAVE");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LeaveResult | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (employeeId === "" || !date) return;
    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      setResult(await onSubmit(employeeId, date, type, reason.trim() || null));
      setReason("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-md border border-slate-200 bg-white p-4">
      <h2 className="mb-3 font-semibold text-slate-900">Add leave</h2>

      <label className="mb-2 block text-xs text-slate-600">
        Employee
        <select
          required
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value ? Number(e.target.value) : "")}
          className={inputClass}
        >
          <option value="">Select…</option>
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {employees
                .filter((e) => e.group === g)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="mb-2 grid grid-cols-2 gap-2">
        <label className="block text-xs text-slate-600">
          Date
          <input
            type="date"
            required
            min={days[0]}
            max={days[days.length - 1]}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-xs text-slate-600">
          Type
          <select value={type} onChange={(e) => setType(e.target.value as LeaveType)} className={inputClass}>
            <option value="LEAVE">Leave</option>
            <option value="COMP_OFF">Comp off</option>
          </select>
        </label>
      </div>

      <label className="mb-3 block text-xs text-slate-600">
        Reason
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Optional"
          className={inputClass}
        />
      </label>

      <button
        type="submit"
        disabled={disabled || submitting || employeeId === "" || !date}
        className="w-full rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Saving & regenerating…" : "Add leave & regenerate"}
      </button>

      {error && <p className="mt-3 rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">{error}</p>}

      {result && (
        <div
          className={`mt-3 rounded px-2 py-1.5 text-xs ${
            result.newGaps > 0 ? "bg-amber-50 text-amber-900" : "bg-green-50 text-green-800"
          }`}
        >
          <p className="font-medium">Leave saved. {summarize(result)}.</p>
          {result.replacedManual && (
            <p className="mt-0.5 opacity-80">That day had a manual edit; it was replaced with the leave.</p>
          )}
        </div>
      )}
    </form>
  );
}
