import pg from 'pg';

// int8 (bigint) e numeric voltam como número: valores em centavos cabem com folga em 2^53.
pg.types.setTypeParser(20, Number);
pg.types.setTypeParser(1700, Number);
// `date` fica como 'YYYY-MM-DD' (sem fuso). Como Date, o JSON sairia como timestamp deslocado.
pg.types.setTypeParser(1082, v => v);

const g = globalThis as unknown as { __pool?: pg.Pool };
export const pool = (g.__pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 }));

export type Ator = { ator: string; tipo: 'humano' | 'agente' | 'sistema'; origem?: string | null };

/** Transação em que toda escrita é auditada com o ator e a origem (lidos pelo trigger `auditar`). */
export async function tx<T>(ator: Ator, fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('begin');
    await c.query(
      `select set_config('app.ator', $1, true), set_config('app.ator_tipo', $2, true), set_config('app.origem', $3, true)`,
      [ator.ator, ator.tipo, ator.origem ?? ''],
    );
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
