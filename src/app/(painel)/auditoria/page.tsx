import { PageHeader } from '@/components/PageHeader';
import { Badge, Card, Vazio } from '@/components/ui';
import { pool } from '@/lib/db';
import { dataHoraBR } from '@/lib/fmt';
import { sessaoAtual } from '@/lib/session';

const TOM = { INSERT: 'ok', UPDATE: 'azul', DELETE: 'perigo' } as const;

export default async function Auditoria() {
  await sessaoAtual();
  const { rows } = await pool.query('select id, ts, ator, ator_tipo, origem, acao, entidade, entidade_id from auditoria order by id desc limit 100');
  return (
    <div>
      <PageHeader titulo="Auditoria" subtitulo="Últimas 100 alterações, com quem fez e de onde veio." />
      <Card>
        {rows.length === 0 ? <Vazio>Nenhuma alteração registrada.</Vazio> : (
          <ul className="divide-y divide-white/5">
            {rows.map(r => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]">
                <span className="flex items-center gap-2"><Badge tom={TOM[r.acao as keyof typeof TOM]}>{r.acao}</Badge>{r.entidade} #{r.entidade_id}</span>
                <span className="text-mute">{r.ator}{r.origem ? ` · ${r.origem}` : ''} · {dataHoraBR(r.ts)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
