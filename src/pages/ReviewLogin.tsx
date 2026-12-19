import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ErrorBox } from '../components/ui';

export default function ReviewLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      nav('/review');
    } else {
      const { data, error } = await supabase.auth.signUp({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      if (data.session) nav('/review');
      else setInfo('Account created. Confirm the email Supabase sent you, then log in. (Or turn off "Confirm email" in Supabase → Authentication → Sign In / Providers.)');
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <div className="card">
        <h1 className="mb-1 text-xl font-extrabold">Reviewer {mode === 'login' ? 'login' : 'sign up'}</h1>
        <p className="mb-5 text-sm text-slate-500">Only campus reviewers can give verdicts.</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="pw">Password</label>
            <input id="pw" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </div>
          {error && <ErrorBox msg={error} />}
          {info && <p className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">{info}</p>}
          <button className="btn-primary w-full" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create reviewer account'}</button>
        </form>
        <button className="mt-4 w-full text-center text-sm text-indigo-600 hover:underline" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
          {mode === 'login' ? 'No account? Create one' : 'Have an account? Log in'}
        </button>
      </div>
    </div>
  );
}
