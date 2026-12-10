import type { MonthData } from "../services/rosterService";
import type { Lookups } from "../lib/lookups";
import { getFilterOptions, VIEW_LABELS, type Filter, type FilterOption, type ViewMode } from "../lib/filters";

type Props = {
  data: MonthData;
  lookups: Lookups;
  filter: Filter;
  onChange: (filter: Filter) => void;
  employeeCount: number;
};

const selectClass = "rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm";

function groupOptions(options: FilterOption[]): [string | undefined, FilterOption[]][] {
  const groups = new Map<string | undefined, FilterOption[]>();
  for (const o of options) {
    const list = groups.get(o.group) ?? [];
    list.push(o);
    groups.set(o.group, list);
  }
  return [...groups.entries()];
}

export function Filters({ data, lookups, filter, onChange, employeeCount }: Props) {
  const options = getFilterOptions(data, lookups, filter.view);

  const changeView = (view: ViewMode) => {
    const first = getFilterOptions(data, lookups, view)[0];
    onChange({ view, id: first?.id ?? null });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex items-center gap-2 text-sm text-slate-700">
        View
        <select
          value={filter.view}
          onChange={(e) => changeView(e.target.value as ViewMode)}
          className={selectClass}
        >
          {(Object.keys(VIEW_LABELS) as ViewMode[]).map((v) => (
            <option key={v} value={v}>
              {VIEW_LABELS[v]}
            </option>
          ))}
        </select>
      </label>

      {filter.view !== "COMPANY" && (
        <select
          aria-label={VIEW_LABELS[filter.view]}
          value={filter.id ?? ""}
          onChange={(e) => onChange({ view: filter.view, id: Number(e.target.value) })}
          className={`${selectClass} min-w-56`}
          disabled={options.length === 0}
        >
          {options.length === 0 && <option value="">None available</option>}
          {groupOptions(options).map(([group, items]) => {
            const rendered = items.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ));
            return group ? (
              <optgroup key={group} label={group}>
                {rendered}
              </optgroup>
            ) : (
              rendered
            );
          })}
        </select>
      )}

      <span className="text-sm text-slate-500">
        {employeeCount} {employeeCount === 1 ? "employee" : "employees"}
      </span>
    </div>
  );
}
