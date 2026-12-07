// Dados fictícios SÓ para ver o painel funcionando em desenvolvimento. Não rode em produção.
// Uso: DATABASE_URL=... node scripts/seed-exemplo.mjs
import pg from 'pg';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const u = (await db.query(`insert into usuarios (nome, apelido, email) values ('Usuário Exemplo','exemplo','exemplo@example.com') on conflict (apelido) do update set nome = excluded.nome returning id`)).rows[0].id;
const p = (await db.query(`insert into produtos (slug, nome) values ('produto-exemplo','Produto Exemplo') on conflict (slug) do update set nome = excluded.nome returning id`)).rows[0].id;
for (const [nome, empresa, etapa, valor] of [['Contato A', 'Empresa A', 'novo', 150000], ['Contato B', 'Empresa B', 'proposta', 480000], ['Contato C', 'Empresa C', 'ganho', 920000]]) {
  const c = (await db.query(`insert into contatos (nome, empresa) values ($1,$2) returning id`, [nome, empresa])).rows[0].id;
  await db.query(`insert into leads (contato_id, produto_id, etapa, valor_estimado_centavos, responsavel_usuario_id) values ($1,$2,$3,$4,$5)`, [c, p, etapa, valor, u]);
}
await db.end();
console.log('dados de exemplo criados');
