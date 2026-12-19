import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../lib/api';
import Timeline from '../components/Timeline';
import { LinkIcon, UsersIcon } from '../components/icons';
import { ErrorBox, FlagList, RiskBadge, Spinner, StatusBadge } from '../components/ui';

export default function Track() {
  const { code } = useParams();
  const [input, setInput] = useState(code || '');
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    if (!code) return;
    setInput(code);
    setLoading(true);
    setError('');
    setData(null);
    api(`/reports/${code}`).then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [code]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-4xl font-bold tracking-[-0.045em]">Track my report</h1>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (input.trim()) nav(`/track/${input.trim().toUpperCase()}`); }}>
        <input className="input uppercase" placeholder="PD-XXXXXX" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-primary">Track</button>
      </form>
      {!code && <p className="text-sm text-slate-500">Try a demo code: <button className="text-indigo-600 hover:underline" onClick={() => nav('/track/PD-DEMO05')}>PD-DEMO05</button> (resolved) or <button className="text-indigo-600 hover:underline" onClick={() => nav('/track/PD-DEMO01')}>PD-DEMO01</button> (pending)</p>}
      {loading && <Spinner />}
      {error && <ErrorBox msg={error} />}
      {data && (
        <>
          <div className="card">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold text-indigo-700">{data.tracking_code}</p>
              <StatusBadge status={data.status} />
            </div>
            <Timeline status={data.status} verdict={data.verdict} createdAt={data.created_at} viewedAt={data.first_viewed_at} reviewedAt={data.reviewed_at} note={data.reviewer_note} />
          </div>
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Your report</h2>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                {CATEGORY_LABEL[data.category]} · <RiskBadge risk={data.risk} score={data.risk_score} />
              </div>
            </div>
            <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-700">{data.message_text}</p>
            {data.raw_url && <p className="flex items-start gap-1.5 break-all text-xs text-slate-500"><LinkIcon className="mt-0.5 shrink-0" /> {data.raw_url}</p>}
            {data.report_count > 1 && <p className="flex items-center gap-2 text-sm text-ink"><UsersIcon size={16} /> {data.report_count} students reported this link in total.</p>}
            <FlagList flags={data.flags} />
          </div>
        </>
      )}
    </div>
  );
}
