import Link from 'next/link';
import { Avatar, Badge, Bar, Card, Kpi, Vazio } from '@/components/ui';
import { Funil3D } from '@/components/Funil3D';
import { pool } from '@/lib/db';
import { brl, brlCurto, dataBR, saudacao } from '@/lib/fmt';
import { sessaoAtual } from '@/lib/session';

const ETAPAS: [string, string, string][] = [
  ['novo', 'Novo', '#38bdf8'], ['contatado', 'Contatado', '#3b82f6'], ['qualificado', 'Qualificado', '#6366f1'],
  ['proposta', 'Proposta', '#8b5cf6'], ['negociacao', 'Negociação', '#c084fc'], ['ganho', 'Ganho', '#34d399'], ['perdido', 'Perdido', '#fb7185'],
];

export default async function Dashboard() {
  const { usuario } = await sessaoAtual();
  const [porEtapa, semanas, porResp, inter] = await Promise.all([
    pool.query(`select etapa, count(*)::int as qtd, coalesce(sum(valor_estimado_centavos), 0)::bigint as total from leads group by etapa`),
    pool.query(`select count(*)::int as qtd from generate_series(0, 7) s
                left join leads l on l.created_at >= date_trunc('week', now()) - (s || ' week')::interval
                                 and l.created_at <  date_trunc('week', now()) - ((s - 1) || ' week')::interval
                group by s order by s desc`),
    pool.query(`select u.apelido, count(*)::int as qtd, coalesce(sum(l.valor_estimado_centavos), 0)::bigint as total
                  from leads l join usuarios u on u.id = l.responsavel_usuario_id
                 where l.etapa not in ('ganho', 'perdido') group by u.apelido order by total desc limit 6`),
    pool.query(`select i.tipo, i.resumo, i.ocorrida_em, c.nome as contato from interacoes i join contatos c on c.id = i.contato_id order by i.ocorrida_em desc limit 5`),
  ]);

  const e = (k: string) => porEtapa.rows.find(r => r.etapa === k);
  const qtd = (k: string) => Number(e(k)?.qtd ?? 0);
  const total = (k: string) => Number(e(k)?.total ?? 0);
  const abertas = ETAPAS.filter(([k]) => !['ganho', 'perdido'].includes(k)).reduce((s, [k]) => s + qtd(k), 0);
  const valorAberto = ETAPAS.filter(([k]) => !['ganho', 'perdido'].includes(k)).reduce((s, [k]) => s + total(k), 0);
  const fechados = qtd('ganho') + qtd('perdido');
  const conversao = fechados ? Math.round((qtd('ganho') / fechados) * 100) : 0;
  const maxEtapa = Math.max(1, ...ETAPAS.map(([k]) => qtd(k)));
  const maxResp = Math.max(1, ...porResp.rows.map(r => Number(r.total)));
  const serie = semanas.rows.map(r => Number(r.qtd));

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[28px] font-semibold tracking-tight">{saudacao()}, {usuario.apelido} <span aria-hidden>👋</span></h1>
        <p className="mt-1 text-[14px] text-mute">Veja como está o funil de vendas hoje.</p>
      </header>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Leads ativos" valor={abertas} nota="no funil" serie={serie} cor="#818cf8" href="/crm" />
        <Kpi label="Em negociação" valor={brlCurto(valorAberto)} nota="valor estimado em aberto" cor="#8b5cf6" />
        <Kpi label="Ganhos" valor={qtd('ganho')} tom="ok" nota={brl(total('ganho'))} cor="#34d399" />
        <Kpi label="Conversão" valor={`${conversao}%`} nota={`${qtd('ganho')} de ${fechados} fechados`} cor="#38bdf8" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card title="Funil" subtitle="Leads por etapa" className="xl:col-span-2"
          action={<Link href="/crm" className="btn btn-ghost">Abrir CRM</Link>}>
          <ul className="space-y-3">
            {ETAPAS.map(([k, rotulo, cor]) => (
              <li key={k} className="glass-sub p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-[14px]">
                  <span className="font-medium">{rotulo}</span>
                  <span className="flex gap-1.5"><Badge tom="azul">{qtd(k)} lead{qtd(k) === 1 ? '' : 's'}</Badge><Badge>{brlCurto(total(k))}</Badge></span>
                </div>
                <Bar pct={(qtd(k) / maxEtapa) * 100} cor={cor} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Funil 3D" subtitle="Da entrada até o ganho">
          <Funil3D camadas={ETAPAS.filter(([k]) => k !== 'perdido').map(([k, rotulo, cor]) => ({ rotulo, cor, qtd: qtd(k), nota: brlCurto(total(k)) }))} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card title="Por responsável" subtitle="Valor em aberto">
          {porResp.rows.length === 0 ? <Vazio>Nenhum lead com responsável.</Vazio> : (
            <ul className="space-y-3">
              {porResp.rows.map(r => (
                <li key={r.apelido} className="glass-sub flex items-center gap-4 p-3.5">
                  <Avatar apelido={r.apelido} className="h-11 w-11" />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-center justify-between text-[14px]">
                      <span className="truncate font-medium">{r.apelido}</span>
                      <span className="flex gap-1.5"><Badge tom="azul">{r.qtd} abertos</Badge><Badge>{brlCurto(Number(r.total))}</Badge></span>
                    </div>
                    <Bar pct={(Number(r.total) / maxResp) * 100} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Últimas interações" subtitle="Atividade recente">
          {inter.rows.length === 0 ? <Vazio>Nenhuma interação ainda.</Vazio> : (
            <ul className="space-y-3">
              {inter.rows.map((i, n) => (
                <li key={n} className="glass-sub p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[14px]">
                    <span className="font-medium">{i.contato}</span><Badge tom="azul">{i.tipo}</Badge>
                  </div>
                  <p className="mt-1 text-[13px] text-mute">{i.resumo}</p>
                  <p className="mt-1 text-[11px] text-faint">{dataBR(i.ocorrida_em)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
