import { supabase } from './supabase';

export type Flag = { rule: string; label: string; explanation: string; weight: number };
export type Risk = 'low' | 'medium' | 'high';
export type Verdict = 'safe' | 'suspicious' | 'scam';
export type Status = 'submitted' | 'under_review' | 'resolved';

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.auth) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  const res = await fetch(`/api${path}`, {
    method: opts.method || (opts.body !== undefined ? 'POST' : 'GET'),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Request failed (${res.status})`), { status: res.status });
  return data as T;
}

export const riskFromScore = (s: number): Risk => (s >= 60 ? 'high' : s >= 30 ? 'medium' : 'low');

export const CATEGORY_LABEL: Record<string, string> = {
  internship: 'Internship',
  fee: 'Fee / payment',
  scholarship: 'Scholarship',
  job: 'Job offer',
  other: 'Other',
};

export function timeAgo(iso: string | null | undefined) {
  if (!iso) return '';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
