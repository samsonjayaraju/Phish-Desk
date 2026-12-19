import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, CATEGORY_LABEL, riskFromScore, timeAgo, type Verdict } from '../lib/api';
import { useReviewer } from '../lib/useReviewer';
import { ErrorBox, FlagList, RiskBadge, Spinner, StatusBadge, VerdictBadge } from '../components/ui';

const OPTIONS: { v: Verdict; label: string; cls: string }[] = [
  { v: 'safe', label: '✅ Safe', cls: 'border-emerald-500 bg-emerald-50 text-emerald-800' },
  { v: 'suspicious', label: '⚠️ Suspicious', cls: 'border-amber-500 bg-amber-50 text-amber-800' },
  { v: 'scam', label: '🚨 Scam', cls: 'border-red-500 bg-red-50 text-red-800' },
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
    <div className="space-y-5">
      <Link to="/review" className="text-sm text-indigo-600 hover:underline">← Back to queue</Link>
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="break-all font-mono text-xl font-extrabold">{g.domain || 'Message without a link'}</p>
            {g.url && <p className="break-all font-mono text-xs text-slate-400">{g.url}</p>}
            <p className="mt-1 text-sm text-slate-500">{CATEGORY_LABEL[g.category]} · {g.report_count} report{g.report_count > 1 ? 's' : ''} · first seen {timeAgo(g.created_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <RiskBadge risk={riskFromScore(g.max_risk)} score={g.max_risk} />
            <StatusBadge status={g.status} />
            {g.verdict && <VerdictBadge verdict={g.verdict} />}
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <h2 className="font-bold">Reports in this group</h2>
          {data.reports.map((r: any) => (
            <div key={r.tracking_code} className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-700">{r.tracking_code}</span>
                <span className="flex items-center gap-2">{timeAgo(r.created_at)} <RiskBadge risk={riskFromScore(r.risk_score)} score={r.risk_score} /></span>
              </div>
              <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm">{r.message_text}</p>
              {r.raw_url && <p className="break-all font-mono text-xs text-slate-500">🔗 {r.raw_url}</p>}
              <FlagList flags={r.flags} />
            </div>
          ))}
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          <div className="card space-y-4">
            <h2 className="font-bold">Your verdict</h2>
            <p className="text-xs text-slate-500">Applies to all {g.report_count} report{g.report_count > 1 ? 's' : ''} in this group. "Scam" publishes it on the alert board.</p>
            <div className="grid gap-2">
              {OPTIONS.map((o) => (
                <button key={o.v} onClick={() => { setVerdict(o.v); setSaved(false); }} className={`rounded-xl border-2 px-4 py-2.5 text-left font-semibold transition ${verdict === o.v ? o.cls : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>
                  {o.label}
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
