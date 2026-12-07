// Teste de integração: precisa do app rodando (BASE_URL), do banco (DATABASE_URL) com migrations aplicadas
// e de API_TOKEN (32+ caracteres) igual nos dois lados.
import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:3100';
const TOKEN = process.env.API_TOKEN;
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
const agente = (path, init = {}) => fetch(BASE + path, { ...init, headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json', 'x-origem': 'teste:1', ...init.headers } });

test.before(() => db.connect());
test.after(() => db.end());

test('token errado → 401', async () => {
  assert.equal((await fetch(BASE + '/api/v1/contatos', { headers: { authorization: 'Bearer errado' } })).status, 401);
});

test('validação: campo obrigatório ausente → 422; enum inválido → 422', async () => {
  assert.equal((await agente('/api/v1/contatos', { method: 'POST', body: '{}' })).status, 422);
  const c = await (await agente('/api/v1/contatos', { method: 'POST', body: JSON.stringify({ nome: 'Contato de teste' }) })).json();
  assert.equal((await agente('/api/v1/leads', { method: 'POST', body: JSON.stringify({ contato_id: c.id, etapa: 'inexistente' }) })).status, 422);
});

test('lead: criar (default do banco), mover de etapa e auditar o agente com a origem', async () => {
  const c = await (await agente('/api/v1/contatos', { method: 'POST', body: JSON.stringify({ nome: 'Contato do lead' }) })).json();
  const r = await agente('/api/v1/leads', { method: 'POST', body: JSON.stringify({ contato_id: c.id }) });
  assert.equal(r.status, 201);
  const l = await r.json();
  assert.equal(l.etapa, 'novo');
  const up = await agente(`/api/v1/leads/${l.id}`, { method: 'PATCH', body: JSON.stringify({ etapa: 'proposta' }) });
  assert.equal((await up.json()).etapa, 'proposta');
  const aud = (await db.query(`select ator, ator_tipo, origem, acao from auditoria where entidade='leads' and entidade_id=$1 order by id`, [String(l.id)])).rows;
  assert.deepEqual(aud.map(a => a.acao), ['INSERT', 'UPDATE']);
  assert.ok(aud.every(a => a.ator === 'agente' && a.ator_tipo === 'agente' && a.origem === 'teste:1'));
});

test('o agente não apaga registros', async () => {
  const c = await (await agente('/api/v1/contatos', { method: 'POST', body: JSON.stringify({ nome: 'Não apagar' }) })).json();
  assert.equal((await agente(`/api/v1/contatos/${c.id}`, { method: 'DELETE' })).status, 403);
});

test('a auditoria é imutável', async () => {
  await assert.rejects(db.query('delete from auditoria'), /imutável/);
});
