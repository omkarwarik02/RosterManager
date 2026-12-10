import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as rosterService from "../services/rosterService";
import type { MonthData } from "../services/rosterService";
import type { Conflict, LeaveType, RosterStatus } from "../types/types";
import { buildLookups, cellKey, type Lookups } from "../lib/lookups";

export type LeaveResult = {
  newGaps: number;
  resolvedGaps: number;
  totalGaps: number;
  replacedManual: boolean;
};

export type RosterState = {
  month: string;
  setMonth: (month: string) => void;
  data: MonthData | null;
  lookups: Lookups | null;
  gaps: Conflict[];
  schedulerConflicts: Conflict[] | null;
  loading: boolean;
  generating: boolean;
  error: string | null;
  reload: () => Promise<void>;
  generate: () => Promise<void>;
  setCell: (
    employeeId: number,
    date: string,
    status: RosterStatus,
    coverProcessId: number | null,
    note: string | null,
  ) => Promise<void>;
  addLeave: (employeeId: number, date: string, type: LeaveType, reason: string | null) => Promise<LeaveResult>;
  clearError: () => void;
};

const gapKey = (c: Conflict) => `${c.process_id}|${c.date}`;

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function useRoster(initialMonth = "2027-01"): RosterState {
  const [month, setMonthState] = useState(initialMonth);
  const [data, setData] = useState<MonthData | null>(null);
  const [gaps, setGaps] = useState<Conflict[]>([]);
  const [schedulerConflicts, setSchedulerConflicts] = useState<Conflict[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const lookups = useMemo(() => (data ? buildLookups(data) : null), [data]);

  const setMonth = useCallback((next: string) => {
    setMonthState(next);
    setSchedulerConflicts(null);
    setData(null);
    setGaps([]);
    setError(null);
    setLoading(true);
  }, []);

  const fetchInto = useCallback(async (m: string, id: number) => {
    try {
      const d = await rosterService.loadMonth(m);
      if (id !== requestId.current) return;
      setData(d);
      setGaps(rosterService.findGaps(m, d));
    } catch (err) {
      if (id === requestId.current) setError(message(err));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInto(month, ++requestId.current);
  }, [month, fetchInto]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    await fetchInto(month, ++requestId.current);
  }, [month, fetchInto]);

  const generate = useCallback(async () => {
    const id = ++requestId.current;
    setGenerating(true);
    setError(null);
    try {
      const conflicts = await rosterService.generateAndSave(month);
      if (id !== requestId.current) return;
      setSchedulerConflicts(conflicts);
      setLoading(true);
      await fetchInto(month, id);
    } catch (err) {
      if (id === requestId.current) setError(message(err));
    } finally {
      if (id === requestId.current) setGenerating(false);
    }
  }, [month, fetchInto]);

  const setCell = useCallback<RosterState["setCell"]>(
    async (employeeId, date, status, coverProcessId, note) => {
      await rosterService.setCell(employeeId, date, status, coverProcessId, note);
      setLoading(true);
      setError(null);
      await fetchInto(month, ++requestId.current);
    },
    [month, fetchInto],
  );

  const addLeave = useCallback<RosterState["addLeave"]>(
    async (employeeId, date, type, reason) => {
      const id = ++requestId.current;
      const before = new Set(gaps.map(gapKey));
      const existing = lookups?.cellByKey.get(cellKey(employeeId, date));
      const replacedManual = !!existing?.is_manual && existing.status !== type;

      setGenerating(true);
      setError(null);
      try {
        await rosterService.addLeave(employeeId, date, type, reason);
        if (replacedManual) await rosterService.setCell(employeeId, date, type, null, reason);
        const conflicts = await rosterService.generateAndSave(month);
        const fresh = await rosterService.loadMonth(month);
        const after = rosterService.findGaps(month, fresh);

        if (id === requestId.current) {
          setSchedulerConflicts(conflicts);
          setData(fresh);
          setGaps(after);
        }

        const afterKeys = new Set(after.map(gapKey));
        return {
          newGaps: [...afterKeys].filter((k) => !before.has(k)).length,
          resolvedGaps: [...before].filter((k) => !afterKeys.has(k)).length,
          totalGaps: after.length,
          replacedManual,
        };
      } finally {
        if (id === requestId.current) setGenerating(false);
      }
    },
    [month, lookups, gaps],
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    month,
    setMonth,
    data,
    lookups,
    gaps,
    schedulerConflicts,
    loading,
    generating,
    error,
    reload,
    generate,
    setCell,
    addLeave,
    clearError,
  };
}
