import type { Status, Verdict } from '../lib/api';
import { VerdictBadge } from './ui';

export default function Timeline({ status, verdict, createdAt, viewedAt, reviewedAt, note }: {
  status: Status; verdict: Verdict | null; createdAt: string; viewedAt?: string | null; reviewedAt?: string | null; note?: string | null;
}) {
  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleString() : '');
  const steps = [
    { key: 'submitted', title: 'Submitted', done: true, when: fmt(createdAt) },
    { key: 'under_review', title: 'Under review', done: status !== 'submitted', when: fmt(viewedAt) },
    { key: 'resolved', title: 'Resolved', done: status === 'resolved', when: fmt(reviewedAt) },
  ];
  return (
    <ol className="relative space-y-6 border-l-2 border-slate-200 pl-6">
      {steps.map((s) => (
        <li key={s.key} className="relative">
          <span className={`absolute -left-[33px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${s.done ? 'bg-indigo-600' : 'bg-slate-300'}`} />
          <p className={`font-semibold ${s.done ? 'text-slate-900' : 'text-slate-400'}`}>
            {s.title} {s.key === 'resolved' && s.done && <span className="ml-2 align-middle"><VerdictBadge verdict={verdict} /></span>}
          </p>
          {s.done && s.when && <p className="text-xs text-slate-500">{s.when}</p>}
          {s.key === 'resolved' && s.done && note && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700"><span className="font-semibold text-ink">Reviewer note:</span> {note}</p>}
        </li>
      ))}
    </ol>
  );
}
