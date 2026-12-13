import { neon } from '@neondatabase/serverless';
import { handleAuth, handleData } from '../lib/auth-core.mjs';

export default async (req) => {
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  if (req.method !== 'POST') return json(405, { ok: false, error: 'Method not allowed' });
  const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) return json(500, { ok: false, error: 'Database is not connected to this site' });

  const sql = neon(url);
  const db = {
    query: async (text, params) => {
      const r = await sql.query(text, params);
      return Array.isArray(r) ? r : (r.rows || []);
    },
  };
  const body = await req.json().catch(() => ({}));
  const isData = body.action === 'data_get' || body.action === 'data_set';
  const out = isData ? await handleData(body, db) : await handleAuth(body, db);
  return json(out.status, out.body);
};
