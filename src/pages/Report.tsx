import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, CATEGORY_LABEL } from '../lib/api';
import { ErrorBox } from '../components/ui';

const SAMPLE = {
  message:
    'Congratulations! You have been selected for a paid internship at Internshala with stipend Rs 25,000/month. No interview required. Pay registration fee of Rs 999 within 24 hours to confirm your seat. Contact HR on WhatsApp.',
  url: 'https://www.internshala-careers.xyz/apply?utm_source=whatsapp',
  category: 'internship',
};

export default function Report() {
  const [message, setMessage] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('internship');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/reports', { body: { message, url, category } });
      nav(`/result/${res.code}`, { state: res });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-bold tracking-[-0.045em]">Report a suspicious message</h1>
      <p className="mt-2 mb-8 text-slate-500">Anonymous. You'll get a tracking code to follow the review.</p>
      <form onSubmit={submit} className="card space-y-5">
        <div>
          <div className="flex items-end justify-between">
            <label className="label" htmlFor="msg">Message text *</label>
            <button type="button" className="mb-1.5 text-xs font-medium text-indigo-600 hover:underline" onClick={() => { setMessage(SAMPLE.message); setUrl(SAMPLE.url); setCategory(SAMPLE.category); }}>
              Fill a sample scam
            </button>
          </div>
          <textarea id="msg" className="input min-h-36" placeholder="Paste the WhatsApp / email / SMS text here…" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} />
        </div>
        <div>
          <label className="label" htmlFor="url">Link in the message (optional)</label>
          <input id="url" className="input" placeholder="e.g. bit.ly/xyz or https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
          <p className="mt-1 text-xs text-slate-500">Don't open it. Just copy it here. Reports with the same link are grouped together.</p>
        </div>
        <div>
          <span className="label">Category</span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(CATEGORY_LABEL).map(([k, v]) => (
              <button type="button" key={k} onClick={() => setCategory(k)} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${category === k ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
        {error && <ErrorBox msg={error} />}
        <button className="btn-primary w-full py-3 text-base" disabled={loading || message.trim().length < 10}>
          {loading ? 'Checking…' : 'Submit & check warning signs'}
        </button>
      </form>
    </div>
  );
}
