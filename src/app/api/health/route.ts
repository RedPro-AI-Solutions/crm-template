import { pool } from '@/lib/db';

/** Sem autenticação, sem dados: só confirma que o app e o banco respondem (healthcheck do container). */
export async function GET() {
  try {
    await pool.query('select 1');
    return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
