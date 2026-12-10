type Props = {
  month: string;
  onMonthChange: (month: string) => void;
  onGenerate: () => void;
  loading: boolean;
  generating: boolean;
};

export function Header({ month, onMonthChange, onGenerate, loading, generating }: Props) {
  const busy = loading || generating;

  return (
    <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
      <h1 className="text-xl font-semibold text-slate-900">Smart Roster Manager</h1>

      <div className="flex items-center gap-3">
        {loading && !generating && <span className="text-sm text-slate-500">Loading…</span>}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          Month
          <input
            type="month"
            value={month}
            disabled={generating}
            onChange={(e) => e.target.value && onMonthChange(e.target.value)}
            className="rounded-md border border-slate-300 px-2 py-1.5 text-sm disabled:opacity-50"
          />
        </label>

        <button
          type="button"
          onClick={onGenerate}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {generating && (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {generating ? "Generating…" : "Generate roster"}
        </button>
      </div>
    </header>
  );
}
