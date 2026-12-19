// Applies supabase/migrations/*.sql (and supabase/seed.sql with --seed) using DATABASE_URL.
// Usage: npm run db:migrate   |   npm run db:seed
import postgres from 'postgres';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Add it to .env.local first.');
  process.exit(1);
}
const sql = postgres(url, { prepare: false, ssl: /localhost|127.0.0.1/.test(url) ? false : 'require', max: 1, onnotice: () => {} });
const dir = 'supabase/migrations';
try {
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    await sql.unsafe(readFileSync(join(dir, f), 'utf8'));
    console.log('applied', f);
  }
  if (process.argv.includes('--seed')) {
    await sql.unsafe(readFileSync('supabase/seed.sql', 'utf8'));
    console.log('seeded demo data');
  }
  const [c] = await sql`select (select count(*) from groups)::int as groups, (select count(*) from reports)::int as reports`;
  console.log('db now has', c);
} catch (e) {
  console.error('failed:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
