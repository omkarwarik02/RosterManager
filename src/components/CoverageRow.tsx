import type { ProcessCoverage } from "../lib/coverage";

type Props = {
  label: string;
  days: string[];
  coverage: ProcessCoverage;
};

export function CoverageRow({ label, days, coverage }: Props) {
  return (
    <tr>
      <th className="sticky left-0 z-10 border-r border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-left font-medium text-slate-800">
        {label}
      </th>
      {days.map((day) => {
        const c = coverage.days.get(day);
        if (!c || !c.open) {
          return (
            <td key={day} title="Closed" className="border-b border-slate-100 text-center text-slate-400">
              —
            </td>
          );
        }
        const ok = c.working >= c.min;
        return (
          <td
            key={day}
            title={`${c.working} working, ${c.min} required`}
            className={`border-b border-slate-100 px-0.5 py-1.5 text-center font-semibold ${
              ok ? "bg-green-50 text-green-700" : "bg-red-100 text-red-700"
            }`}
          >
            {c.working}/{c.min}
          </td>
        );
      })}
    </tr>
  );
}
