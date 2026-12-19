import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

export default function Home() {
  const [code, setCode] = useState('');
  const [stats, setStats] = useState<{ reports: number; scams: number; groups: number } | null>(null);
  const nav = useNavigate();
  useEffect(() => {
    api('/stats').then((s) => setStats(s.totals)).catch(() => {});
  }, []);

  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 px-6 py-12 text-white shadow-lg sm:px-12">
        <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">Campus scam reporting</p>
        <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-5xl">Got a "too good to be true" internship or fee message?</h1>
        <p className="mt-4 max-w-xl text-indigo-100">Paste it here. We instantly flag the warning signs, a reviewer gives a verdict, and confirmed scams are posted so no other student falls for it.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/report" className="btn bg-white px-6 py-3 text-base text-indigo-700 hover:bg-indigo-50">🚩 Report a scam</Link>
          <Link to="/alerts" className="btn border border-white/40 px-6 py-3 text-base text-white hover:bg-white/10">📢 Check alerts</Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Reports submitted', stats?.reports],
          ['Confirmed scams', stats?.scams],
          ['Unique links/messages', stats?.groups],
        ].map(([label, v]) => (
          <div key={label as string} className="card text-center">
            <p className="text-3xl font-extrabold text-indigo-700">{v ?? '–'}</p>
            <p className="text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="card">
        <h2 className="mb-1 text-lg font-bold">Track your report</h2>
        <p className="mb-4 text-sm text-slate-500">Enter the tracking code you got after submitting.</p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) nav(`/track/${code.trim().toUpperCase()}`);
          }}
        >
          <input className="input font-mono uppercase" placeholder="PD-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn-primary">Track</button>
        </form>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['1. Report', 'Paste the message and link. No login needed.'],
          ['2. Instant check', 'Our rules flag fees, urgency, OTP requests, fake domains and more.'],
          ['3. Verdict & alert', 'A reviewer marks it safe, suspicious or scam. Scams go on the public board.'],
        ].map(([t, d]) => (
          <div key={t} className="card">
            <p className="font-bold text-indigo-700">{t}</p>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
