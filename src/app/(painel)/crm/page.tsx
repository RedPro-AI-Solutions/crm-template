import { Abrir, BotaoNovo } from '@/components/Form';
import { PageHeader } from '@/components/PageHeader';
import { Avatar, Badge, Card, Vazio } from '@/components/ui';
import { sessaoAtual } from '@/lib/session';
import { pool } from '@/lib/db';
import { brlCurto, dataBR } from '@/lib/fmt';
import { camposDe } from '@/lib/meta';
import { carregarOpcoes } from '@/lib/opcoes';

const ETAPAS: [string, string, string][] = [
  ['novo', 'Novo', '#38bdf8'], ['contatado', 'Contatado', '#3b82f6'], ['qualificado', 'Qualificado', '#6366f1'],
  ['proposta', 'Proposta', '#8b5cf6'], ['negociacao', 'Negociação', '#c084fc'], ['ganho', 'Ganho', '#34d399'], ['perdido', 'Perdido', '#fb7185'],
];

export default async function Crm() {
  await sessaoAtual();
  const [leads, contatos, inter, opcoes] = await Promise.all([
    pool.query(`select l.*, c.nome as contato, c.empresa, c.telefone, u.apelido as responsavel, u.nome as responsavel_nome, p.nome as produto
                  from leads l join contatos c on c.id = l.contato_id left join usuarios u on u.id = l.responsavel_usuario_id left join produtos p on p.id = l.produto_id
                 order by l.updated_at desc`),
    pool.query(`select * from contatos order by nome limit 200`),
    pool.query(`select i.*, c.nome as contato from interacoes i join contatos c on c.id = i.contato_id order by i.ocorrida_em desc limit 8`),
    carregarOpcoes('usuarios', 'produtos', 'contatos', 'leads'),
  ]);
  const cL = camposDe('leads'), cC = camposDe('contatos'), cI = camposDe('interacoes'), cU = camposDe('usuarios'), cP = camposDe('produtos');
  const total = leads.rows.filter(l => !['ganho', 'perdido'].includes(l.etapa)).reduce((s, l) => s + Number(l.valor_estimado_centavos ?? 0), 0);

  return (
    <div>
      <PageHeader titulo="CRM" subtitulo={`${leads.rowCount} leads · ${brlCurto(total)} em negociação`}>
        <BotaoNovo recurso="usuarios" campos={cU} titulo="Novo responsável">Responsável</BotaoNovo>
        <BotaoNovo recurso="produtos" campos={cP} titulo="Novo produto">Produto</BotaoNovo>
        <BotaoNovo recurso="interacoes" campos={cI} opcoes={opcoes} titulo="Nova interação" padrao={{ tipo: 'nota', ocorrida_em: new Date().toISOString() }}>Interação</BotaoNovo>
        <BotaoNovo recurso="contatos" campos={cC} titulo="Novo contato">Contato</BotaoNovo>
        <BotaoNovo recurso="leads" campos={cL} opcoes={opcoes} titulo="Novo lead">Lead</BotaoNovo>
      </PageHeader>

      <div className="scroll-fino -mx-4 flex gap-4 overflow-x-auto px-4 pb-4">
        {ETAPAS.map(([k, rotulo, cor]) => {
          const col = leads.rows.filter(l => l.etapa === k);
          return (
            <div key={k} className="glass glass-flat flex min-h-[max(620px,calc(100vh-15rem))] w-[290px] shrink-0 flex-col p-4">
              <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                <span className="flex items-center gap-2 text-[13.5px] font-semibold"><i className="h-2.5 w-2.5 rounded-full" style={{ background: cor, boxShadow: `0 0 10px ${cor}` }} />{rotulo}</span>
                <Badge>{col.length}</Badge>
              </div>
              <ul className="flex flex-1 flex-col gap-3">
                {col.length === 0 && <li className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-white/10 p-4 text-center text-[12.5px] text-faint">Nenhum cliente nesta etapa</li>}
                {col.map(l => (
                  <li key={l.id}>
                    <Abrir recurso="leads" campos={cL} opcoes={opcoes} registro={l} titulo={`Lead · ${l.contato}`} className="glass-sub block w-full p-3.5 text-left transition-transform hover:-translate-y-0.5">
                      <div className="text-[14px] font-semibold">{l.contato}</div>
                      {l.empresa && <div className="text-[12px] text-mute">{l.empresa}</div>}
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="text-[13px] font-medium text-sky-300">{l.valor_estimado_centavos ? brlCurto(Number(l.valor_estimado_centavos)) : '—'}</span>
                        <span className="flex items-center gap-1.5 text-[11.5px] text-mute">{l.produto && <Badge tom="violeta">{l.produto}</Badge>}{l.responsavel && <Avatar apelido={l.responsavel} className="h-6 w-6 text-[9px]" />}</span>
                      </div>
                    </Abrir>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Contatos">
          {contatos.rowCount === 0 ? <Vazio>Nenhum contato.</Vazio> : (
            <ul className="divide-y divide-white/5">
              {contatos.rows.map(c => (
                <li key={c.id}><Abrir recurso="contatos" campos={cC} registro={c} titulo="Editar contato" className="flex w-full items-center justify-between gap-3 py-2.5 text-left">
                  <span><span className="text-[14px] font-medium">{c.nome}</span>{c.empresa && <span className="ml-2 text-[12px] text-mute">{c.empresa}</span>}</span>
                  <span className="text-[12px] text-mute">{c.telefone ?? c.email ?? ''}</span>
                </Abrir></li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Últimas interações">
          {inter.rowCount === 0 ? <Vazio>Nenhuma interação registrada.</Vazio> : (
            <ul className="space-y-3">
              {inter.rows.map(i => (
                <li key={i.id} className="glass-sub p-3">
                  <div className="flex items-center justify-between"><span className="text-[13.5px] font-medium">{i.contato}</span><Badge tom="azul">{i.tipo}</Badge></div>
                  <p className="mt-1 text-[13px] text-mute">{i.resumo}</p><div className="mt-1 text-[11.5px] text-faint">{dataBR(i.ocorrida_em)}</div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
