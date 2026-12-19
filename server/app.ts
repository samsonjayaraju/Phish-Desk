import { Hono } from 'hono';
import type { Context, Next } from 'hono';
import { db } from './db.js';
import { analyze, riskFromScore } from './rules.js';
import { extractUrl, messageKey, normalizeUrl, parseUrl } from './normalize.js';

const CATEGORIES = ['internship', 'fee', 'scholarship', 'job', 'other'] as const;
const VERDICTS = ['safe', 'suspicious', 'scam'] as const;

type Env = { Variables: { reviewer: { id: string; email: string } } };

export const app = new Hono<Env>().basePath('/api');

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: err.message || 'Server error' }, 500);
});

function trackingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I confusion
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `PD-${s}`;
}

// ---------- Public ----------

app.get('/health', async (c) => {
  try {
    const [row] = await db()`select count(*)::int as groups from groups`;
    return c.json({ ok: true, db: true, groups: row.groups });
  } catch (e) {
    return c.json({ ok: true, db: false, error: (e as Error).message }, 200);
  }
});

app.post('/reports', async (c) => {
  const body: any = await c.req.json().catch(() => ({}));
  const message = String(body.message ?? '').trim();
  const rawUrlInput = String(body.url ?? '').trim();
  const category = CATEGORIES.includes(body.category) ? body.category : 'other';
  const screenshotUrl = typeof body.screenshotUrl === 'string' && body.screenshotUrl.startsWith('https://') ? body.screenshotUrl : null;

  if (message.length < 10) return c.json({ error: 'Please paste the suspicious message (at least 10 characters).' }, 400);
  if (message.length > 5000) return c.json({ error: 'Message is too long (max 5000 characters).' }, 400);

  let urlWarning: string | null = null;
  let url = parseUrl(rawUrlInput);
  if (rawUrlInput && !url) urlWarning = "That link doesn't look valid, so we saved the message without it.";
  const rawUrl = url ? rawUrlInput : extractUrl(message);
  if (!url && rawUrl) url = parseUrl(rawUrl);

  const analysis = analyze(message, url);
  const groupKey = url ? normalizeUrl(url) : messageKey(message);
  const domain = url ? url.hostname.toLowerCase().replace(/^www\./, '') : null;

  const sql = db();
  const result = await sql.begin(async (tx) => {
    const [group] = await tx`
      insert into groups (group_key, url, domain, category, report_count, max_risk)
      values (${groupKey}, ${url ? url.href : null}, ${domain}, ${category}, 1, ${analysis.score})
      on conflict (group_key) do update set
        report_count = groups.report_count + 1,
        max_risk = greatest(groups.max_risk, excluded.max_risk),
        updated_at = now()
      returning id, report_count, status, verdict, reviewer_note`;

    let code = trackingCode();
    for (let i = 0; i < 5; i++) {
      const [exists] = await tx`select 1 from reports where tracking_code = ${code}`;
      if (!exists) break;
      code = trackingCode();
    }
    await tx`
      insert into reports (tracking_code, group_id, message_text, raw_url, category, risk_score, flags, screenshot_url)
      values (${code}, ${group.id}, ${message}, ${rawUrl}, ${category}, ${analysis.score}, ${tx.json(analysis.flags as any)}, ${screenshotUrl})`;
    return { code, group };
  });

  return c.json(
    {
      code: result.code,
      score: analysis.score,
      risk: analysis.risk,
      flags: analysis.flags,
      groupId: result.group.id,
      groupReportCount: result.group.report_count,
      groupStatus: result.group.status,
      groupVerdict: result.group.verdict,
      reviewerNote: result.group.reviewer_note,
      urlWarning,
    },
    201,
  );
});

app.get('/reports/:code', async (c) => {
  const code = c.req.param('code').trim().toUpperCase();
  const [r] = await db()`
    select r.tracking_code, r.message_text, r.raw_url, r.category, r.risk_score, r.flags, r.screenshot_url, r.created_at,
           g.status, g.verdict, g.reviewer_note, g.reviewed_at, g.report_count, g.domain, g.first_viewed_at
    from reports r join groups g on g.id = r.group_id
    where r.tracking_code = ${code}`;
  if (!r) return c.json({ error: 'No report found with that tracking code.' }, 404);
  return c.json({ ...r, risk: riskFromScore(r.risk_score) });
});

app.get('/alerts', async (c) => {
  const rows = await db()`
    select g.id, g.domain, g.url, g.category, g.report_count, g.max_risk, g.reviewer_note, g.reviewed_at,
      (select r.message_text from reports r where r.group_id = g.id order by r.risk_score desc, r.created_at limit 1) as sample_message,
      coalesce((
        select jsonb_agg(distinct f->>'label')
        from reports r, jsonb_array_elements(r.flags) f where r.group_id = g.id
      ), '[]'::jsonb) as warning_signs
    from groups g
    where g.verdict = 'scam'
    order by g.reviewed_at desc nulls last`;
  return c.json(rows);
});

app.get('/stats', async (c) => {
  const sql = db();
  const [totals] = await sql`
    select (select count(*)::int from reports) as reports,
           (select count(*)::int from groups) as groups,
           (select count(*)::int from groups where verdict = 'scam') as scams,
           (select count(*)::int from groups where status <> 'resolved') as open`;
  const byDay = await sql`
    select to_char(d::date, 'YYYY-MM-DD') as day, count(r.id)::int as count
    from generate_series(current_date - 13, current_date, interval '1 day') d
    left join reports r on r.created_at::date = d::date
    group by d order by d`;
  const byCategory = await sql`select category, count(*)::int as count from reports group by category order by count desc`;
  const topSigns = await sql`
    select f->>'label' as label, count(*)::int as count
    from reports r, jsonb_array_elements(r.flags) f
    group by 1 order by 2 desc limit 6`;
  return c.json({ totals, byDay, byCategory, topSigns });
});

// ---------- Reviewer (Supabase Auth JWT) ----------

async function requireReviewer(c: Context<Env>, next: Next) {
  const token = c.req.header('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return c.json({ error: 'Login required' }, 401);
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!base || !key) return c.json({ error: 'SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY not set on the server' }, 500);

  // Ask Supabase Auth who this token belongs to (works with both legacy and asymmetric JWT keys).
  const res = await fetch(`${base}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: key } });
  if (!res.ok) return c.json({ error: 'Session expired, please log in again' }, 401);
  const user = (await res.json()) as { id: string; email?: string };

  const allowed = (process.env.REVIEWER_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  const email = (user.email || '').toLowerCase();
  if (allowed.length && !allowed.includes(email)) return c.json({ error: 'This account is not a reviewer' }, 403);

  c.set('reviewer', { id: user.id, email });
  await next();
}

app.use('/review/*', requireReviewer);

app.get('/review/me', (c) => c.json(c.get('reviewer')));

app.get('/review/groups', async (c) => {
  const status = c.req.query('status') || 'open';
  const sql = db();
  const where =
    status === 'all' ? sql`true` : status === 'resolved' ? sql`g.status = 'resolved'` : sql`g.status <> 'resolved'`;
  const rows = await sql`
    select g.id, g.group_key, g.domain, g.url, g.category, g.report_count, g.max_risk, g.status, g.verdict, g.updated_at,
      (select r.message_text from reports r where r.group_id = g.id order by r.created_at desc limit 1) as latest_message
    from groups g
    where ${where}
    order by g.report_count desc, g.max_risk desc, g.updated_at desc`;
  return c.json(rows);
});

app.get('/review/groups/:id', async (c) => {
  const id = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: 'Bad id' }, 400);
  const sql = db();
  const [group] = await sql`
    update groups set status = 'under_review', first_viewed_at = coalesce(first_viewed_at, now())
    where id = ${id} and status = 'submitted'
    returning *`;
  const [g] = group ? [group] : await sql`select * from groups where id = ${id}`;
  if (!g) return c.json({ error: 'Group not found' }, 404);
  const reports = await sql`
    select tracking_code, message_text, raw_url, category, risk_score, flags, screenshot_url, created_at
    from reports where group_id = ${id} order by created_at desc`;
  return c.json({ group: g, reports });
});

app.post('/review/groups/:id/verdict', async (c) => {
  const id = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return c.json({ error: 'Bad id' }, 400);
  const body: any = await c.req.json().catch(() => ({}));
  if (!VERDICTS.includes(body.verdict)) return c.json({ error: 'verdict must be safe, suspicious or scam' }, 400);
  const note = String(body.note ?? '').trim().slice(0, 1000);
  const reviewer = c.get('reviewer');
  const [g] = await db()`
    update groups set status = 'resolved', verdict = ${body.verdict}, reviewer_note = ${note || null},
      reviewed_by = ${reviewer.email}, reviewed_at = now(), first_viewed_at = coalesce(first_viewed_at, now()), updated_at = now()
    where id = ${id}
    returning *`;
  if (!g) return c.json({ error: 'Group not found' }, 404);
  return c.json(g);
});

app.notFound((c) => c.json({ error: 'Not found' }, 404));
