import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';

const Arrow = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
const Check = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7" /></svg>
);

const RED_FLAGS = [
  ['01', 'Asks you to pay', '"Registration fee", "refundable deposit", "pay ₹999 to confirm".'],
  ['02', 'Wants your OTP or bank details', 'OTP, PIN, card number, Aadhaar or password over a message.'],
  ['03', 'Fake urgency', '"Within 24 hours", "only 3 seats left", "closes today".'],
  ['04', 'Lookalike domains', 'internshala-careers.xyz, amaz0n-jobs.com, punycode tricks.'],
  ['05', 'Hidden or unsafe links', 'URL shorteners, raw IP addresses, plain http://.'],
  ['06', 'Too good to be true', '₹50,000 stipend, no interview, "you are selected".'],
];

export default function Home() {
  const [code, setCode] = useState('');
  const [stats, setStats] = useState<{ reports: number; scams: number; groups: number; open: number } | null>(null);
  const nav = useNavigate();
  useEffect(() => {
    api('/stats').then((s) => setStats(s.totals)).catch(() => {});
  }, []);

  return (
    <div className="-mt-10">
      {/* Hero */}
      <section className="grid items-center gap-14 py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-20 lg:py-24">
        <div>
          <div className="eyebrow flex items-center gap-2">
            <span className="h-[7px] w-[7px] rounded-full bg-emerald-500 shadow-[0_0_0_4px_color-mix(in_srgb,var(--green-mid)_15%,transparent)]" />
            {stats ? `${stats.reports} reports · ${stats.scams} confirmed scams` : 'Campus scam reporting'}
          </div>
          <h1 className="my-6 text-[clamp(44px,5.3vw,76px)] font-bold leading-[0.96] tracking-[-0.06em]">
            Got a strange offer?<br />Check it <em className="serif">before you pay.</em>
          </h1>
          <p className="max-w-[510px] text-lg leading-relaxed text-muted">
            Paste a suspicious internship, fee or scholarship message. PhishDesk flags the warning signs instantly, reviewers confirm it, and real scams get posted for every student.
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            <Link to="/report" className="btn-primary gap-5">Report a message <Arrow /></Link>
            <Link to="/alerts" className="btn-ghost">View scam alerts</Link>
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
            Anonymous. No login. Takes 20 seconds.
          </p>
        </div>

        {/* Product preview card (always dark, like a terminal) */}
        <div className="rotate-[.4deg] overflow-hidden rounded-2xl border border-[#292b27] bg-[#10110f] text-[#e7e8e4] shadow-[0_28px_70px_rgba(0,0,0,.13)]">
          <div className="flex h-[55px] items-center justify-between border-b border-[#292b27] px-6 text-[11px] uppercase tracking-[0.09em] text-[#9da098]">
            <span>Instant check</span>
            <span className="rounded-[5px] bg-[rgba(220,80,80,.14)] px-2 py-1 font-semibold text-[#f3938d]">High risk · 100</span>
          </div>
          <div className="space-y-5 p-6">
            <p className="rounded-xl border border-[#262824] bg-[#151613] p-4 text-sm leading-relaxed text-[#c9cbc4]">
              "Congratulations! You are selected for a paid internship. Stipend ₹25,000. No interview required. Pay registration fee of ₹999 within 24 hours…"
            </p>
            <p className="font-mono text-xs text-[#898d84]">
              <span className="text-[#646861]">link →</span> internshala-careers<span className="text-[#f3938d]">.xyz</span>/apply
            </p>
            <ul className="space-y-2.5 border-y border-[#262824] py-4 text-[13px]">
              {['Asks you to pay', 'Creates false urgency', 'Too good to be true', 'Lookalike brand domain', 'Unusual domain ending'].map((f) => (
                <li key={f} className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><span className="text-[#f3938d]">⚠</span>{f}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#898d84]">👥 4 other students reported this link</span>
              <span className="font-mono text-[#7bdaa7]">PD-7K3F9Q</span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="grid grid-cols-2 border-y border-slate-200 md:grid-cols-4">
        {[
          ['Reports submitted', stats?.reports],
          ['Unique links', stats?.groups],
          ['Confirmed scams', stats?.scams],
          ['Awaiting review', stats?.open],
        ].map(([label, v], i) => (
          <div key={label as string} className={`px-2 py-7 sm:px-6 ${i % 2 === 1 ? 'border-l' : ''} ${i >= 2 ? 'border-t md:border-t-0' : ''} ${i === 2 ? 'md:border-l' : ''} border-slate-200`}>
            <p className="text-4xl font-bold tracking-[-0.04em]">{v ?? '–'}</p>
            <p className="mt-1 text-xs text-muted">{label}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-[820px] py-28">
        <div className="text-center">
          <span className="eyebrow">How it works</span>
          <h2 className="mt-2.5 mb-2 text-[clamp(34px,5vw,50px)] font-bold leading-[1.05] tracking-[-0.045em]">Report once. Warn everyone.</h2>
          <p className="text-muted">One student's report protects the whole campus.</p>
        </div>
        <div className="mt-14 grid gap-8 sm:grid-cols-3">
          {[
            ['01', 'Paste the message', 'Copy the WhatsApp, SMS or email text and the link. No account needed.'],
            ['02', 'See the red flags', 'Rule-based checks explain exactly why it looks risky, in plain language.'],
            ['03', 'Get a verdict', 'Reviewers mark it safe, suspicious or scam. Track it with your code.'],
          ].map(([n, t, d]) => (
            <article key={n} className="relative border-t border-slate-200 pt-5">
              <b className="absolute top-6 right-0 font-mono text-[10px] text-slate-400">{n}</b>
              <h3 className="mt-8 mb-2 text-[15px] font-semibold">{t}</h3>
              <p className="text-[13px] leading-relaxed text-muted">{d}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Red flags (inverted section) */}
      <section className="grid gap-14 rounded-[22px] bg-ink px-7 py-16 text-page sm:px-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-24">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.11em] opacity-60">What we check</span>
          <h2 className="mt-3 mb-5 text-[clamp(36px,4vw,54px)] font-bold leading-[1.04] tracking-[-0.045em]">
            Real offers <em className="serif">never</em> ask you to pay.
          </h2>
          <p className="leading-relaxed opacity-70">Every report runs through ten weighted rules. Each warning comes with a one-line reason, so students learn the pattern, not just the verdict.</p>
          <ul className="mt-6 grid gap-3 text-[13px]">
            <li className="flex items-center gap-2.5"><Check /> Reports with the same link are grouped automatically</li>
            <li className="flex items-center gap-2.5"><Check /> One verdict resolves the whole group</li>
            <li className="flex items-center gap-2.5"><Check /> Confirmed scams go straight to the alert board</li>
          </ul>
        </div>
        <div className="overflow-hidden rounded-[14px] border border-[color-mix(in_srgb,var(--page)_18%,transparent)]">
          {RED_FLAGS.map(([n, t, d]) => (
            <div key={n} className="grid grid-cols-[34px_1fr] gap-3 border-b border-[color-mix(in_srgb,var(--page)_14%,transparent)] p-5 last:border-0">
              <span className="font-mono text-[11px] opacity-50">{n}</span>
              <div>
                <p className="text-sm font-semibold">{t}</p>
                <p className="mt-1 text-xs leading-relaxed opacity-65">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Track */}
      <section className="mx-auto my-28 max-w-[820px] rounded-[18px] border border-slate-200 bg-white px-6 py-14 text-center sm:px-12">
        <span className="eyebrow">Already reported?</span>
        <h2 className="mt-3 mb-2.5 text-[34px] font-bold tracking-[-0.035em]">Track your report.</h2>
        <p className="mx-auto max-w-md text-muted">Enter the code you got after submitting to see where the review stands.</p>
        <form
          className="mx-auto mt-7 flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) nav(`/track/${code.trim().toUpperCase()}`);
          }}
        >
          <input className="input h-12 uppercase" placeholder="PD-XXXXXX" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Tracking code" />
          <button className="btn-primary h-12">Track</button>
        </form>
      </section>

      {/* Final CTA */}
      <section className="px-5 pb-28 text-center">
        <h2 className="mt-4 mb-2.5 text-[clamp(42px,6vw,68px)] font-bold tracking-[-0.055em]">Don't forward it. <em className="serif">Report it.</em></h2>
        <p className="mb-7 text-muted">It takes less time than replying to the scammer.</p>
        <Link to="/report" className="btn-primary mx-auto w-fit gap-5">Report a message <Arrow /></Link>
      </section>
    </div>
  );
}
