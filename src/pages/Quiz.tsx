import { useState } from 'react';
import { Link } from 'react-router-dom';

const QUESTIONS = [
  { q: '"You are selected for a ₹30,000/month internship. Pay ₹499 registration fee to confirm." What is this?', options: ['Genuine offer', 'Scam'], answer: 1, why: 'Real internships never ask you to pay to join. A fee is the #1 red flag.' },
  { q: 'Which link is most likely the official Google careers page?', options: ['careers.google.com', 'google-careers.xyz', 'g00gle-jobs.com'], answer: 0, why: 'Only careers.google.com is on Google’s own domain. The others imitate the brand.' },
  { q: 'A "scholarship officer" asks for the OTP you just received to "verify" your account. You should…', options: ['Share it, they need it', 'Never share it'], answer: 1, why: 'An OTP is like the key to your account. No real officer will ever ask for it.' },
  { q: 'A recruiter emails you from hr.infosys.hiring@gmail.com. This is…', options: ['Normal', 'Suspicious'], answer: 1, why: 'Big companies use their own email domain (e.g. @infosys.com), not Gmail.' },
  { q: '"Only 2 seats left! Pay within 1 hour or lose your offer." This pressure is meant to…', options: ['Help you decide', 'Stop you from checking'], answer: 1, why: 'Fake urgency rushes you so you don’t stop and verify with friends or the placement cell.' },
];

export default function Quiz() {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const done = i >= QUESTIONS.length;

  if (done)
    return (
      <div className="card mx-auto max-w-lg text-center">
        <p className="text-5xl">{score >= 4 ? '🏆' : score >= 2 ? '👍' : '📚'}</p>
        <h1 className="mt-3 text-4xl font-bold tracking-[-0.045em]">You scored {score}/{QUESTIONS.length}</h1>
        <p className="mt-2 text-slate-600">{score >= 4 ? 'Scam-proof! Share this with your friends.' : 'Keep these red flags in mind: fees, urgency, OTP requests and fake domains.'}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button className="btn-ghost" onClick={() => { setI(0); setScore(0); setPicked(null); }}>Try again</button>
          <Link className="btn-primary" to="/alerts">See real alerts</Link>
        </div>
      </div>
    );

  const Q = QUESTIONS[i];
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span className="font-semibold text-indigo-700">🧠 Scam awareness quiz</span>
        <span>Question {i + 1} of {QUESTIONS.length} · Score {score}</span>
      </div>
      <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-indigo-600 transition-all" style={{ width: `${(i / QUESTIONS.length) * 100}%` }} /></div>
      <div className="card space-y-4">
        <p className="text-lg font-semibold">{Q.q}</p>
        <div className="grid gap-2">
          {Q.options.map((o, idx) => {
            const state = picked === null ? '' : idx === Q.answer ? 'border-emerald-500 bg-emerald-50' : idx === picked ? 'border-red-500 bg-red-50' : 'opacity-60';
            return (
              <button key={o} disabled={picked !== null} onClick={() => { setPicked(idx); if (idx === Q.answer) setScore((s) => s + 1); }} className={`rounded-xl border-2 border-slate-200 px-4 py-3 text-left font-medium ${state}`}>
                {o}
              </button>
            );
          })}
        </div>
        {picked !== null && (
          <>
            <p className={`rounded-xl p-3 text-sm ${picked === Q.answer ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'}`}>{picked === Q.answer ? '✅ Correct! ' : '❌ Not quite. '}{Q.why}</p>
            <button className="btn-primary w-full" onClick={() => { setI(i + 1); setPicked(null); }}>{i + 1 === QUESTIONS.length ? 'See result' : 'Next question'}</button>
          </>
        )}
      </div>
    </div>
  );
}
