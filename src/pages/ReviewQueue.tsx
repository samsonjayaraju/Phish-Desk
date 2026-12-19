import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, CATEGORY_LABEL, riskFromScore, timeAgo } from '../lib/api';
import { logout, useReviewer } from '../lib/useReviewer';
import { ErrorBox, RiskBadge, Spinner, StatusBadge, VerdictBadge } from '../components/ui';

const TABS = [
  { key: 'open', label: 'Open queue' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'all', label: 'All' },
];

export default function ReviewQueue() {
  const session = useReviewer();
  const [tab, setTab] = useState('open');
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const nav = useNavigate();

  useEffect(() => {
    if (!session) return;
    setRows(null);
    setError('');
    api(`/review/groups?status=${tab}`, { auth: true })
      .then(setRows)
      .catch((e) => (e.status === 401 ? nav('/review/login') : setError(e.message)));
  }, [session, tab, nav]);

  if (session === undefined) return <Spinner />;
  if (!session) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl font-bold tracking-[-0.045em]">Review queue</h1>
          <p className="mt-2 text-sm text-slate-500">Grouped by link. Most-reported first, then highest risk.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-500">{session.user.email}</span>
          <button className="btn-ghost" onClick={async () => { await logout(); nav('/review/login'); }}>Log out</button>
        </div>
      </div>
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`flex-1 rounded-lg px-3 py-1.5 font-medium ${tab === t.key ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{t.label}</button>
        ))}
      </div>
      {error && <ErrorBox msg={error} />}
      {!rows && !error && <Spinner />}
      {rows && rows.length === 0 && <p className="card text-center text-slate-500">Nothing here. The queue is clear.</p>}
      <div className="space-y-3">
        {rows?.map((g) => (
          <Link key={g.id} to={`/review/${g.id}`} className="card flex flex-col gap-2 transition hover:border-indigo-300 hover:bg-slate-50 sm:flex-row sm:items-center">
            <div className="flex w-20 shrink-0 flex-col items-center rounded-xl bg-indigo-50 py-2">
              <span className="text-4xl font-bold tracking-[-0.045em] text-indigo-700">{g.report_count}</span>
              <span className="text-[10px] font-semibold uppercase text-indigo-500">reports</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{g.domain || 'Message without a link'}</p>
              <p className="truncate text-sm text-slate-500">{g.latest_message}</p>
              <p className="text-xs text-slate-400">{CATEGORY_LABEL[g.category]} · updated {timeAgo(g.updated_at)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RiskBadge risk={riskFromScore(g.max_risk)} score={g.max_risk} />
              <StatusBadge status={g.status} />
              {g.verdict && <VerdictBadge verdict={g.verdict} />}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
