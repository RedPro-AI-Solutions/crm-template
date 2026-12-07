// Dados fictícios SÓ para ver o painel funcionando em desenvolvimento. Não rode em produção.
// Uso: DATABASE_URL=... node scripts/seed-exemplo.mjs
import pg from 'pg';
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const user = async (nome, apelido, email) => (await db.query(`insert into usuarios (nome, apelido, email) values ($1,$2,$3) on conflict (apelido) do update set nome = excluded.nome returning id`, [nome, apelido, email])).rows[0].id;
const u1 = await user('Usuário Exemplo', 'exemplo', 'exemplo@example.com');
const u2 = await user('Segundo Exemplo', 'segundo', 'segundo@example.com');
const p = (await db.query(`insert into produtos (slug, nome) values ('produto-exemplo','Produto Exemplo') on conflict (slug) do update set nome = excluded.nome returning id`)).rows[0].id;
const leads = [
  ['Contato A', 'Empresa A', 'novo', 150000, u1], ['Contato D', 'Empresa D', 'contatado', 230000, u2],
  ['Contato E', 'Empresa E', 'qualificado', 670000, u1], ['Contato B', 'Empresa B', 'proposta', 480000, u2],
  ['Contato F', 'Empresa F', 'negociacao', 1200000, u1], ['Contato C', 'Empresa C', 'ganho', 920000, u2],
  ['Contato G', 'Empresa G', 'perdido', 310000, u1],
];
const ids = {};
for (const [nome, empresa, etapa, valor, resp] of leads) {
  const c = (await db.query(`insert into contatos (nome, empresa) values ($1,$2) returning id`, [nome, empresa])).rows[0].id;
  ids[nome] = c;
  await db.query(`insert into leads (contato_id, produto_id, etapa, valor_estimado_centavos, responsavel_usuario_id) values ($1,$2,$3,$4,$5)`, [c, p, etapa, valor, resp]);
}
for (const [nome, tipo, resumo] of [['Contato E', 'whatsapp', 'Enviada proposta comercial'], ['Contato B', 'reuniao', 'Reunião de apresentação do produto'], ['Contato F', 'ligacao', 'Negociação de prazo e condições']]) {
  await db.query(`insert into interacoes (contato_id, tipo, resumo) values ($1,$2,$3)`, [ids[nome], tipo, resumo]);
}
await db.end();
console.log('dados de exemplo criados');
