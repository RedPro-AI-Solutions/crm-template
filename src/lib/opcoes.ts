import { pool } from './db';

export type Opcao = { id: number; rotulo: string };
export type Opcoes = Record<string, Opcao[]>;

const FONTES: Record<string, string> = {
  usuarios: `select id, apelido as rotulo from usuarios where ativo order by apelido`,
  produtos: `select id, nome as rotulo from produtos order by nome`,
  contatos: `select id, nome || coalesce(' · ' || empresa, '') as rotulo from contatos order by nome`,
  leads: `select l.id, c.nome || coalesce(' · ' || p.nome, '') as rotulo from leads l join contatos c on c.id = l.contato_id left join produtos p on p.id = l.produto_id order by c.nome`,
};

/** Opções dos selects de chave estrangeira (só as fontes pedidas). */
export async function carregarOpcoes(...fontes: string[]): Promise<Opcoes> {
  const todas = fontes.length ? fontes : Object.keys(FONTES);
  const rs = await Promise.all(todas.map(f => pool.query(FONTES[f])));
  return Object.fromEntries(todas.map((f, i) => [f, rs[i].rows as Opcao[]]));
}
