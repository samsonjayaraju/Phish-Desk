import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORY_LABEL, riskFromScore, timeAgo, type Verdict } from '../lib/api';
import { LinkIcon } from '../components/icons';
import { useReviewer } from '../lib/useReviewer';
import { ErrorBox, FlagList, RiskBadge, Spinner, StatusBadge, VerdictBadge } from '../components/ui';

const OPTIONS: { v: Verdict; label: string; dot: string; cls: string }[] = [
  { v: 'safe', label: 'Safe', dot: 'bg-success', cls: 'border-emerald-500 bg-emerald-50 text-emerald-800' },
  { v: 'suspicious', label: 'Suspicious', dot: 'bg-warning', cls: 'border-amber-500 bg-amber-50 text-amber-800' },
  { v: 'scam', label: 'Scam', dot: 'bg-danger', cls: 'border-red-500 bg-red-50 text-red-800' },
];

export default function ReviewGroup() {
  const session = useReviewer();
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    if (!session) return;
    api(`/review/groups/${id}`, { auth: true })
      .then((d) => { setData(d); setVerdict(d.group.verdict); setNote(d.group.reviewer_note || ''); })
      .catch((e) => (e.status === 401 ? nav('/review/login') : setError(e.message)));
  }, [session, id, nav]);

  async function submit() {
    if (!verdict) return;
    setSaving(true);
    setError('');
    try {
      const g = await api(`/review/groups/${id}/verdict`, { body: { verdict, note }, auth: true });
      setData((d: any) => ({ ...d, group: g }));
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (error && !data) return <ErrorBox msg={error} />;
  if (!data) return <Spinner />;
  const g = data.group;

  return (
    <div className="space-y-6">
      <Link to="/review" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 -ml-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50">
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true"><path fillRule="evenodd" d="M12.79 5.23a.75.75 0 0 1-.02 1.06L8.83 10l3.94 3.71a.75.75 0 1 1-1.04 1.08l-4.5-4.25a.75.75 0 0 1 0-1.08l4.5-4.25a.75.75 0 0 1 1.06.02Z" clipRule="evenodd" /></svg>
        Back to queue
      </Link>
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-all text-2xl font-bold tracking-tight">{g.domain || 'Message without a link'}</p>
            {g.url && <p className="mt-1 break-all text-sm text-slate-400">{g.url}</p>}
            <p className="mt-3 text-sm text-slate-500">{CATEGORY_LABEL[g.category]} · {g.report_count} report{g.report_count > 1 ? 's' : ''} · first seen {timeAgo(g.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <RiskBadge risk={riskFromScore(g.max_risk)} score={g.max_risk} />
            <StatusBadge status={g.status} />
            {g.verdict && <VerdictBadge verdict={g.verdict} />}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Reports in this group</h2>
          {data.reports.map((r: any) => (
            <div key={r.tracking_code} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{r.tracking_code}</span>
                <span className="flex items-center gap-2">{timeAgo(r.created_at)} <RiskBadge risk={riskFromScore(r.risk_score)} score={r.risk_score} /></span>
              </div>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm">{r.message_text}</p>
              {r.raw_url && <p className="flex items-start gap-1.5 break-all text-xs text-slate-500"><LinkIcon className="mt-0.5 shrink-0" /> {r.raw_url}</p>}
              <FlagList flags={r.flags} />
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <h2 className="mb-4 text-lg font-semibold">Your verdict</h2>
          <div className="card space-y-4">
            <p className="text-xs text-slate-500">Applies to all {g.report_count} report{g.report_count > 1 ? 's' : ''} in this group. "Scam" publishes it on the alert board.</p>
            <div className="grid gap-2">
              {OPTIONS.map((o) => (
                <button key={o.v} onClick={() => { setVerdict(o.v); setSaved(false); }} className={`flex items-center gap-2.5 rounded-xl border-2 px-4 py-2.5 text-left font-semibold transition ${verdict === o.v ? o.cls : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>
                  <span className={`h-2.5 w-2.5 rounded-full ${o.dot}`} />{o.label}
                </button>
              ))}
            </div>
            <div>
              <label className="label" htmlFor="note">Note for students</label>
              <textarea id="note" className="input min-h-24" placeholder="Why? e.g. Real company never charges a fee." value={note} onChange={(e) => { setNote(e.target.value); setSaved(false); }} />
            </div>
            {error && <ErrorBox msg={error} />}
            {saved && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Saved. All reports in this group are now resolved{g.verdict === 'scam' && <> and it's on the <Link className="font-semibold underline" to="/alerts">alert board</Link></>}.</p>}
            <button className="btn-primary w-full" disabled={!verdict || saving} onClick={submit}>{saving ? 'Saving…' : g.verdict ? 'Update verdict' : 'Submit verdict'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
