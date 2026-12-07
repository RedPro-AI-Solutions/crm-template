// Aplica migrations/*.sql em ordem, uma transação por arquivo, registrando em schema_migrations.
import pg from 'pg';
import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const client = new pg.Client({ connectionString: process.env.DATABASE_URL_MIGRATE ?? process.env.DATABASE_URL });
await client.connect();
await client.query('create table if not exists schema_migrations (nome text primary key, aplicada_em timestamptz not null default now())');
const feitas = new Set((await client.query('select nome from schema_migrations')).rows.map(r => r.nome));
for (const f of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) {
  if (feitas.has(f)) continue;
  await client.query('begin');
  try {
    await client.query(await readFile(join(dir, f), 'utf8'));
    await client.query('insert into schema_migrations (nome) values ($1)', [f]);
    await client.query('commit');
    console.log('aplicada:', f);
  } catch (e) {
    await client.query('rollback');
    console.error('falhou:', f, e.message);
    process.exit(1);
  }
}
await client.end();
