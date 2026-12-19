import { useEffect, useState } from 'react';
import { api, CATEGORY_LABEL } from '../lib/api';
import { ErrorBox, Spinner } from '../components/ui';

function Bars({ items, color }: { items: { label: string; count: number }[]; color: string }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-3 text-sm">
          <span className="w-44 shrink-0 truncate text-slate-600" title={i.label}>{i.label}</span>
          <div className="h-6 flex-1 rounded-md bg-slate-100">
            <div className={`flex h-6 items-center justify-end rounded-md px-2 text-xs font-semibold text-white ${color}`} style={{ width: `${Math.max(8, (i.count / max) * 100)}%` }}>{i.count}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Stats() {
  const [s, setS] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/stats').then(setS).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBox msg={error} />;
  if (!s) return <Spinner />;
  const maxDay = Math.max(1, ...s.byDay.map((d: any) => d.count));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-bold tracking-[-0.045em]">Scam trends</h1>
        <p className="mt-2 text-slate-500">What students are reporting on campus.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[['Reports', s.totals.reports], ['Unique groups', s.totals.groups], ['Confirmed scams', s.totals.scams], ['Awaiting review', s.totals.open]].map(([l, v]) => (
          <div key={l} className="card text-center"><p className="text-3xl font-bold text-indigo-700">{v}</p><p className="text-sm text-slate-500">{l}</p></div>
        ))}
      </div>
      <div className="card">
        <h2 className="mb-4 font-bold">Reports per day (last 14 days)</h2>
        <div className="flex h-44 items-end gap-1.5">
          {s.byDay.map((d: any) => (
            <div key={d.day} className="group flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] font-semibold text-slate-500 opacity-0 group-hover:opacity-100">{d.count}</span>
              <div className="w-full rounded-t-md bg-indigo-500 transition group-hover:bg-indigo-600" style={{ height: `${(d.count / maxDay) * 100}%`, minHeight: d.count ? 4 : 1 }} />
              <span className="text-[10px] text-slate-400">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card"><h2 className="mb-4 font-bold">By category</h2><Bars color="bg-violet-500" items={s.byCategory.map((c: any) => ({ label: CATEGORY_LABEL[c.category] || c.category, count: c.count }))} /></div>
        <div className="card"><h2 className="mb-4 font-bold">Most common warning signs</h2><Bars color="bg-red-500" items={s.topSigns} /></div>
      </div>
    </div>
  );
}
