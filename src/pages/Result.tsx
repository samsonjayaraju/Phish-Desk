import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api, type Flag, type Risk, type Verdict } from '../lib/api';
import { CheckCircleIcon, ShieldAlertIcon, UsersIcon } from '../components/icons';
import { ErrorBox, FlagList, RiskBadge, Spinner } from '../components/ui';

type R = { code: string; score: number; risk: Risk; flags: Flag[]; groupReportCount: number; groupStatus: string; groupVerdict: Verdict | null; reviewerNote: string | null; urlWarning?: string | null };

export default function Result() {
  const { code = '' } = useParams();
  const loc = useLocation();
  const [data, setData] = useState<R | null>((loc.state as R) || null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (data) return;
    api(`/reports/${code}`)
      .then((r) => setData({ code: r.tracking_code, score: r.risk_score, risk: r.risk, flags: r.flags, groupReportCount: r.report_count, groupStatus: r.status, groupVerdict: r.verdict, reviewerNote: r.reviewer_note }))
      .catch((e) => setError(e.message));
  }, [code, data]);

  if (error) return <ErrorBox msg={error} />;
  if (!data) return <Spinner />;
  const others = data.groupReportCount - 1;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {data.groupVerdict === 'scam' && (
        <div className="flex gap-3 rounded-2xl bg-danger p-5 text-onsolid">
          <ShieldAlertIcon className="mt-0.5 shrink-0" />
          <div>
            <p className="text-lg font-bold">Reviewers already confirmed this link as a scam.</p>
            <p className="text-sm opacity-90">Do not pay, reply or share any details. {data.reviewerNote}</p>
          </div>
        </div>
      )}
      {data.groupVerdict === 'safe' && (
        <div className="flex gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-5 text-emerald-900">
          <CheckCircleIcon className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">Reviewers checked this link before and marked it safe.</p>
            {data.reviewerNote && <p className="text-sm">{data.reviewerNote}</p>}
          </div>
        </div>
      )}
      {data.urlWarning && <ErrorBox msg={data.urlWarning} />}

      <div className="card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">Instant check</h1>
          <RiskBadge risk={data.risk} score={data.score} big />
        </div>
        <FlagList flags={data.flags} />
      </div>

      {others > 0 && (
        <div className="card flex items-center gap-3 border-indigo-200 bg-indigo-50">
          <UsersIcon className="shrink-0" />
          <p className="text-indigo-900"><b>{others} other student{others > 1 ? 's' : ''}</b> reported this same link. Your report was added to the group.</p>
        </div>
      )}

      <div className="card text-center">
        <p className="text-sm text-slate-500">Your tracking code</p>
        <p className="my-2 text-3xl font-bold tracking-widest text-indigo-700">{data.code}</p>
        <div className="flex justify-center gap-2">
          <button className="btn-ghost" onClick={() => { navigator.clipboard?.writeText(data.code); setCopied(true); }}>{copied ? 'Copied ✓' : 'Copy code'}</button>
          <Link className="btn-primary" to={`/track/${data.code}`}>Track status</Link>
        </div>
      </div>
    </div>
  );
}
