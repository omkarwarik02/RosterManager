import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import type { MonthData } from "../services/rosterService";
import type { Employee, RosterEntry, RosterStatus } from "../types/types";
import { processLabel, type Lookups } from "../lib/lookups";
import { STATUS_META, STATUSES } from "../lib/status";

export type CellEdit = {
  employeeId: number;
  date: string;
  status: RosterStatus;
  coverProcessId: number | null;
  note: string | null;
};

type Props = {
  data: MonthData;
  lookups: Lookups;
  employee: Employee;
  date: string;
  entry?: RosterEntry;
  anchor: DOMRect;
  onClose: () => void;
  onSave: (edit: CellEdit) => Promise<void>;
};

const WIDTH = 288;
const GAP = 6;

export function CellEditor({ data, lookups, employee, date, entry, anchor, onClose, onSave }: Props) {
  const [status, setStatus] = useState<RosterStatus>(entry?.status ?? "WORK");
  const [coverProcessId, setCoverProcessId] = useState<number | null>(entry?.cover_process_id ?? null);
  const [note, setNote] = useState(entry?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pos, setPos] = useState({ top: anchor.bottom + GAP, left: anchor.left });
  const ref = useRef<HTMLDivElement>(null);

  const backupProcessIds = data.assignments
    .filter((a) => a.employee_id === employee.id && a.is_backup)
    .map((a) => a.process_id);

  useLayoutEffect(() => {
    const height = ref.current?.offsetHeight ?? 0;
    const left = Math.max(GAP, Math.min(anchor.left, window.innerWidth - WIDTH - GAP));
    const below = anchor.bottom + GAP;
    const top = below + height > window.innerHeight ? Math.max(GAP, anchor.top - height - GAP) : below;
    setPos({ top, left });
  }, [anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && onClose();
    const onDown = (e: MouseEvent) => {
      if (!saving && ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", onClose);
    };
  }, [onClose, saving]);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave({
        employeeId: employee.id,
        date,
        status,
        coverProcessId: status === "WORK" ? coverProcessId : null,
        note: note.trim() || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`Edit ${employee.name} on ${date}`}
      style={{ top: pos.top, left: pos.left, width: WIDTH }}
      className="fixed z-50 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-xl"
    >
      <div className="mb-2">
        <div className="font-semibold text-slate-900">{employee.name}</div>
        <div className="text-xs text-slate-500">
          {format(parseISO(date), "EEEE d MMMM yyyy")}
          {entry?.is_manual && " · manual"}
        </div>
      </div>

      <div className="mb-3 grid grid-cols-5 gap-1">
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            title={STATUS_META[s].label}
            onClick={() => setStatus(s)}
            className={`rounded py-1.5 text-xs font-semibold ${STATUS_META[s].cell} ${
              status === s ? "ring-2 ring-indigo-600 ring-offset-1" : "opacity-70 hover:opacity-100"
            }`}
          >
            {STATUS_META[s].short}
          </button>
        ))}
      </div>

      {status === "WORK" && backupProcessIds.length > 0 && (
        <label className="mb-2 block text-xs text-slate-600">
          Covering (as backup)
          <select
            value={coverProcessId ?? ""}
            onChange={(e) => setCoverProcessId(e.target.value ? Number(e.target.value) : null)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
          >
            <option value="">— Regular work —</option>
            {backupProcessIds.map((id) => (
              <option key={id} value={id}>
                {processLabel(lookups, id)}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="mb-3 block text-xs text-slate-600">
        Note
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && void save()}
          placeholder="Optional"
          className="mt-1 block w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
        />
      </label>

      {error && <p className="mb-2 rounded bg-red-50 px-2 py-1 text-xs text-red-700">{error}</p>}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="rounded-md bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
