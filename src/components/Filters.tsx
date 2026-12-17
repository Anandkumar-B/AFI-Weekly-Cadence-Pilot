import type { Location } from '../types';

export type FilterKey = 'country' | 'state' | 'city' | 'location' | 'building' | 'floor';
export type FilterState = Partial<Record<FilterKey, string>>;
const KEYS: { key: FilterKey; label: string }[] = [
  { key: 'country', label: 'Country' },
  { key: 'state', label: 'State' },
  { key: 'city', label: 'City' },
  { key: 'location', label: 'Location' },
  { key: 'building', label: 'Building' },
  { key: 'floor', label: 'Floor (optional)' },
];

export function applyFilters(locs: Location[], f: FilterState): Location[] {
  return locs.filter((l) => KEYS.every(({ key }) => !f[key] || (l[key] ?? '') === f[key]));
}

export function Filters({ locations, value, onChange }: { locations: Location[]; value: FilterState; onChange: (f: FilterState) => void }) {
  return (
    <div className="filters">
      {KEYS.map(({ key, label }, i) => {
        // Each dropdown only offers values that fit the filters to its left.
        const upstream: FilterState = {};
        KEYS.slice(0, i).forEach(({ key: k }) => { if (value[k]) upstream[k] = value[k]; });
        const opts = [...new Set(applyFilters(locations, upstream).map((l) => l[key]).filter(Boolean) as string[])].sort();
        return (
          <label key={key}>
            <span>{label}</span>
            <select
              value={value[key] ?? ''}
              disabled={key === 'floor' && opts.length === 0}
              onChange={(e) => {
                const next: FilterState = { ...value, [key]: e.target.value || undefined };
                KEYS.slice(i + 1).forEach(({ key: k }) => delete next[k]);
                onChange(next);
              }}
            >
              <option value="">All</option>
              {opts.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
        );
      })}
      {Object.values(value).some(Boolean) && <button className="link" onClick={() => onChange({})}>Clear</button>}
    </div>
  );
}
