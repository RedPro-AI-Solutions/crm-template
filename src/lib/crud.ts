import { z } from 'zod';
import type { PoolClient } from 'pg';
import { pool, tx } from './db';
import { HttpError, type Sessao } from './auth';
import type { Recurso } from './recursos';

const q = (n: string) => `"${n.replace(/"/g, '""')}"`;   // nomes vêm do registro em código, nunca do request

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
}

export function tratarErro(e: unknown) {
  if (e instanceof HttpError) return json({ erro: e.message }, e.status);
  if (e instanceof z.ZodError) return json({ erro: 'dados inválidos', detalhes: z.flattenError(e).fieldErrors }, 422);
  const pgErr = e as { code?: string; detail?: string; message?: string };
  if (pgErr.code === '23505') return json({ erro: 'registro já existe', detalhe: pgErr.detail }, 409);
  if (pgErr.code === '23503') return json({ erro: 'referência inválida', detalhe: pgErr.detail }, 422);
  if (pgErr.code === '23514' || pgErr.code === '22P02') return json({ erro: 'valor inválido', detalhe: pgErr.message }, 422);
  console.error(e);
  return json({ erro: 'erro interno' }, 500);
}

export async function listar(r: Recurso, url: URL) {
  const where: string[] = [], vals: unknown[] = [];
  for (const f of r.filtros) {
    const v = url.searchParams.get(f);
    if (v !== null) { vals.push(v); where.push(`lower(${q(f)}::text) = lower($${vals.length})`); }   // sem diferenciar maiúsculas (ex.: apelido)
  }
  const limit = Math.min(Number(url.searchParams.get('limit')) || 100, 500);
  const offset = Math.max(Number(url.searchParams.get('offset')) || 0, 0);
  const sql = `select * from ${q(r.tabela)} ${where.length ? 'where ' + where.join(' and ') : ''} order by ${r.ordem} limit ${limit} offset ${offset}`;
  return (await pool.query(sql, vals)).rows;
}

export async function obter(r: Recurso, id: number) {
  const row = (await pool.query(`select * from ${q(r.tabela)} where id = $1`, [id])).rows[0];
  if (!row) throw new HttpError(404, 'não encontrado');
  return row;
}

export const inserir = async (c: PoolClient, tabela: string, dados: Record<string, unknown>) => {
  const cols = Object.keys(dados);
  const sql = cols.length
    ? `insert into ${q(tabela)} (${cols.map(q).join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')}) returning *`
    : `insert into ${q(tabela)} default values returning *`;
  return (await c.query(sql, cols.map(k => dados[k]))).rows[0];
};

function exigirEscrita(r: Recurso, s: Sessao) {
  if (s.tipo === 'agente' && r.agenteSomenteLeitura) throw new HttpError(403, 'este recurso é somente leitura para o agente');
}

export async function criar(r: Recurso, s: Sessao, body: unknown) {
  exigirEscrita(r, s);
  const dados = r.schema.parse(body) as Record<string, unknown>;
  return tx(s, c => inserir(c, r.tabela, dados));
}

export async function atualizar(r: Recurso, s: Sessao, id: number, body: unknown) {
  exigirEscrita(r, s);
  const dados = r.schema.partial().parse(body) as Record<string, unknown>;
  const cols = Object.keys(dados);
  if (!cols.length) throw new HttpError(422, 'nada para atualizar');
  const row = await tx(s, async c =>
    (await c.query(
      `update ${q(r.tabela)} set ${cols.map((k, i) => `${q(k)} = $${i + 1}`).join(', ')} where id = $${cols.length + 1} returning *`,
      [...cols.map(k => dados[k]), id],
    )).rows[0]);
  if (!row) throw new HttpError(404, 'não encontrado');
  return row;
}

export async function apagar(r: Recurso, s: Sessao, id: number) {
  if (s.tipo === 'agente' && !r.agentePodeApagar) throw new HttpError(403, 'o agente não apaga registros: use etapa perdido ou ativo=false');
  const ok = await tx(s, async c => (await c.query(`delete from ${q(r.tabela)} where id = $1`, [id])).rowCount);
  if (!ok) throw new HttpError(404, 'não encontrado');
}
