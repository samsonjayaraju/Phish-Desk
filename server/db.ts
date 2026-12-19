import postgres from 'postgres';

let client: ReturnType<typeof postgres> | null = null;

/** One small pool per serverless instance. Transaction pooler (port 6543) needs prepare:false. */
export function db() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    client = postgres(url, { prepare: false, max: 3, idle_timeout: 20, connect_timeout: 10, ssl: /localhost|127.0.0.1/.test(url) ? false : 'require' });
  }
  return client;
}
