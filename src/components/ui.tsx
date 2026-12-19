import type { Flag, Risk, Status, Verdict } from '../lib/api';
import { WarnIcon } from './icons';

const RISK_STYLE: Record<Risk, string> = {
  low: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  medium: 'bg-amber-100 text-amber-800 ring-amber-200',
  high: 'bg-red-100 text-red-800 ring-red-200',
};

export function RiskBadge({ risk, score, big }: { risk: Risk; score?: number; big?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ${RISK_STYLE[risk]} ${big ? 'px-4 py-1.5 text-base' : 'px-2.5 py-0.5 text-xs'}`}>
      <span className={`h-2 w-2 rounded-full ${risk === 'high' ? 'bg-red-500' : risk === 'medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
      {risk[0].toUpperCase() + risk.slice(1)} risk{score !== undefined && ` · ${score}/100`}
    </span>
  );
}

const VERDICT_STYLE: Record<Verdict, string> = {
  safe: 'bg-success text-onsolid',
  suspicious: 'bg-warning text-onsolid',
  scam: 'bg-danger text-onsolid',
};

export function VerdictBadge({ verdict }: { verdict: Verdict | null }) {
  if (!verdict) return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">Pending</span>;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${VERDICT_STYLE[verdict]}`}>{verdict}</span>;
}

export function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, string> = {
    submitted: 'bg-sky-100 text-sky-800',
    under_review: 'bg-violet-100 text-violet-800',
    resolved: 'bg-ink text-page',
  };
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[status]}`}>{status.replace('_', ' ')}</span>;
}

export function FlagList({ flags }: { flags: Flag[] }) {
  if (!flags.length)
    return <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">No common warning signs found. That doesn't guarantee it's safe, so a reviewer will still check it.</p>;
  return (
    <ul className="space-y-2.5">
      {flags.map((f) => (
        <li key={f.rule} className="flex gap-3 rounded-xl border border-red-100 bg-red-50/60 p-3.5">
          <WarnIcon size={18} className="mt-0.5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-900">{f.label} <span className="ml-1 text-xs font-medium text-red-500">+{f.weight}</span></p>
            <p className="text-sm text-slate-700">{f.explanation}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Spinner() {
  return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" /></div>;
}

export function ErrorBox({ msg }: { msg: string }) {
  return <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">{msg}</div>;
}
