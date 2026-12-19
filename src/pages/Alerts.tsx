import { useEffect, useMemo, useState } from 'react';
import { api, CATEGORY_LABEL, timeAgo } from '../lib/api';
import { NoteIcon, WarnIcon } from '../components/icons';
import { ErrorBox, Spinner } from '../components/ui';

export default function Alerts() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    api('/alerts').then(setRows).catch((e) => setError(e.message));
  }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!rows || !s) return rows;
    return rows.filter((r) => [r.domain, r.url, r.reviewer_note, r.sample_message, r.category].join(' ').toLowerCase().includes(s));
  }, [rows, q]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold tracking-[-0.045em]">Scam alert board</h1>
          <p className="mt-2 text-slate-500">Links and messages our reviewers confirmed as scams. If you got one of these, don't respond.</p>
        </div>
        <input className="input max-w-xs" placeholder="Search domain or keyword…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {error && <ErrorBox msg={error} />}
      {!filtered && !error && <Spinner />}
      {filtered && filtered.length === 0 && <p className="card text-center text-slate-500">No confirmed scams{q ? ' match your search' : ' yet'}.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered?.map((r) => (
          <article key={r.id} className="card border-l-4 border-l-red-500">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold uppercase text-onsolid">Scam</span>
                <span className="text-xs text-slate-500">{CATEGORY_LABEL[r.category]} · confirmed {timeAgo(r.reviewed_at)}</span>
              </div>
              <span className="whitespace-nowrap rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{r.report_count} report{r.report_count > 1 ? 's' : ''}</span>
            </div>
            <p className="break-all text-base font-bold text-red-700">{r.domain || 'Message without link'}</p>
            {r.url && <p className="break-all text-xs text-slate-400">{r.url}</p>}
            {r.sample_message && <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm italic text-slate-600"><p className="line-clamp-3">"{r.sample_message}"</p></div>}
            {r.reviewer_note && <p className="mt-3 flex gap-2 text-sm text-slate-800"><NoteIcon className="mt-[3px] shrink-0 text-slate-500" /><span><b>Reviewer:</b> {r.reviewer_note}</span></p>}
            {r.warning_signs?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.warning_signs.map((w: string) => <span key={w} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-100"><WarnIcon size={11} /> {w}</span>)}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
