import { createHash } from 'node:crypto';

const TRACKING = /^(utm_\w+|fbclid|gclid|igshid|mc_\w+|ref|ref_src|si|_ga)$/i;

/** Parse a user-pasted link. Accepts "site.com/x" without a scheme. Returns null if it isn't a URL. */
export function parseUrl(raw: string | undefined | null): URL | null {
  const s = (raw || '').trim();
  if (!s) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    if (!u.hostname.includes('.') && !/^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return null;
    return u;
  } catch {
    return null;
  }
}

/** Canonical form used as the group key: same link written differently lands in the same group. */
export function normalizeUrl(u: URL): string {
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const params = [...u.searchParams.entries()]
    .filter(([k]) => !TRACKING.test(k))
    .sort(([a], [b]) => a.localeCompare(b));
  const qs = params.length ? '?' + new URLSearchParams(params).toString() : '';
  const port = u.port && !['80', '443'].includes(u.port) ? `:${u.port}` : '';
  let path = u.pathname.replace(/\/+$/, '');
  if (path === '/') path = '';
  return `${host}${port}${path}${qs}`;
}

export function messageKey(text: string): string {
  const canon = text.toLowerCase().replace(/\s+/g, ' ').trim();
  return 'msg:' + createHash('sha256').update(canon).digest('hex').slice(0, 16);
}

/** Pull the first link out of a message if the reporter didn't paste one separately. */
export function extractUrl(text: string): string | null {
  const m = text.match(/\b((https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(\/[^\s)]*)?)/i);
  return m ? m[1] : null;
}
