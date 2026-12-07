'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState, type ReactNode } from 'react';
import { Plus, X } from 'lucide-react';
import type { Campo } from '@/lib/meta';
import type { Opcoes } from '@/lib/opcoes';
import { cn } from './ui';

const ROTULOS: Record<string, string> = {
  nome: 'Nome', apelido: 'Apelido', slug: 'Slug', descricao: 'Descrição', status: 'Status', ativo: 'Ativo',
  responsavel_usuario_id: 'Responsável', produto_id: 'Produto', contato_id: 'Contato', lead_id: 'Lead',
  etapa: 'Etapa', origem: 'Origem', motivo_perda: 'Motivo da perda', valor_estimado_centavos: 'Valor estimado (R$)',
  empresa: 'Empresa', email: 'E-mail', telefone: 'Telefone', notas: 'Notas',
  tipo: 'Tipo', resumo: 'Resumo', ocorrida_em: 'Ocorrida em',
};
const rotulo = (n: string) => ROTULOS[n] ?? n.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const humanizar = (v: string) => v.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());

const paraInput = (c: Campo, v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (c.tipo === 'dinheiro') return (Number(v) / 100).toFixed(2).replace('.', ',');
  if (c.tipo === 'data') return String(v).slice(0, 10);
  if (c.tipo === 'datahora') { const d = new Date(String(v)); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
  if (c.tipo === 'lista') return (v as string[]).join(', ');
  return String(v);
};

/** "1.234,56" e "1234.56" → 1234.56. Com vírgula, o ponto é separador de milhar. */
const parseDinheiro = (raw: string) => Number(raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw);

function payload(campos: Campo[], f: FormData, edicao: boolean) {
  const out: Record<string, unknown> = {};
  for (const c of campos) {
    if (c.tipo === 'booleano') { out[c.nome] = f.get(c.nome) === 'on'; continue; }
    const raw = String(f.get(c.nome) ?? '').trim();
    if (raw === '') { if (edicao) out[c.nome] = c.tipo === 'lista' ? [] : c.obrigatorio ? undefined : null; continue; }
    if (c.tipo === 'numero' || c.tipo === 'ref') out[c.nome] = Number(raw);
    else if (c.tipo === 'dinheiro') out[c.nome] = Math.round(parseDinheiro(raw) * 100);
    else if (c.tipo === 'datahora') out[c.nome] = new Date(raw).toISOString();
    else if (c.tipo === 'lista') out[c.nome] = raw.split(',').map(x => x.trim()).filter(Boolean);
    else out[c.nome] = raw;
  }
  return out;
}

function Entrada({ c, valor, opcoes }: { c: Campo; valor: string; opcoes: Opcoes }) {
  const comum = { name: c.nome, defaultValue: valor, required: c.obrigatorio && c.tipo !== 'booleano', className: 'campo' };
  switch (c.tipo) {
    case 'enum': return <select {...comum}>{!c.obrigatorio && <option value="">{c.anulavel ? '—' : 'Padrão'}</option>}{c.opcoes!.map(o => <option key={o} value={o}>{humanizar(o)}</option>)}</select>;
    case 'ref': return <select {...comum}><option value="">—</option>{(opcoes[c.ref!] ?? []).map(o => <option key={o.id} value={o.id}>{o.rotulo}</option>)}</select>;
    case 'longo': return <textarea {...comum} rows={4} />;
    case 'numero': return <input {...comum} type="number" step="any" />;
    case 'dinheiro': return <input {...comum} type="text" inputMode="decimal" pattern="[0-9.,]*" placeholder="0,00" />;
    case 'data': return <input {...comum} type="date" />;
    case 'datahora': return <input {...comum} type="datetime-local" />;
    case 'booleano': return <input name={c.nome} type="checkbox" defaultChecked={valor === 'true'} className="h-5 w-5 accent-blue-500" />;
    default: return <input {...comum} type="text" />;
  }
}

/** Botão/linha que abre um diálogo de criar ou editar, gerado do schema. `registro` presente = edição. */
export function Abrir({ recurso, campos, opcoes = {}, registro, padrao, titulo, children, className, podeApagar = true }: {
  recurso: string; campos: Campo[]; opcoes?: Opcoes; registro?: Record<string, unknown>; padrao?: Record<string, unknown>;
  titulo: string; children: ReactNode; className?: string; podeApagar?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const edicao = !!registro;

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro(null); setOcupado(true);
    const corpo = payload(campos, new FormData(e.currentTarget), edicao);
    const r = await fetch(`/api/v1/${recurso}${edicao ? `/${registro!.id}` : ''}`, {
      method: edicao ? 'PATCH' : 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
    });
    setOcupado(false);
    if (!r.ok) { const j = await r.json().catch(() => ({})); setErro(`${j.erro ?? 'erro'}${j.detalhes ? ': ' + Object.entries(j.detalhes).map(([k, v]) => `${rotulo(k)} (${(v as string[]).join(', ')})`).join('; ') : ''}`); return; }
    ref.current?.close(); router.refresh();
  }
  async function apagar() {
    if (!confirm('Apagar este registro? Fica registrado na auditoria.')) return;
    setOcupado(true);
    const r = await fetch(`/api/v1/${recurso}/${registro!.id}`, { method: 'DELETE' });
    setOcupado(false);
    if (!r.ok) { setErro((await r.json().catch(() => ({}))).erro ?? 'erro'); return; }
    ref.current?.close(); router.refresh();
  }

  const valores = { ...padrao, ...registro } as Record<string, unknown>;
  return (
    <>
      <button type="button" className={className} onClick={() => { setErro(null); ref.current?.showModal(); }}>{children}</button>
      <dialog ref={ref} onClick={e => { if (e.target === ref.current) ref.current?.close(); }}
        className="glass m-auto w-[min(640px,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-visible p-0 text-ink backdrop:bg-black/60 backdrop:backdrop-blur-sm">
        <form onSubmit={enviar} className="scroll-fino max-h-[calc(100vh-2rem)] overflow-y-auto p-6" key={String(registro?.updated_at ?? 'novo')}>
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-lg font-semibold">{titulo}</h3>
            <button type="button" onClick={() => ref.current?.close()} className="rounded-lg p-1 text-mute hover:bg-white/10" aria-label="Fechar"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {campos.map(c => (
              <label key={c.nome} className={cn('block text-[12.5px] font-medium text-mute', (c.tipo === 'longo' || c.tipo === 'lista') && 'sm:col-span-2', c.tipo === 'booleano' && 'flex items-center gap-3')}>
                <span className={cn(c.tipo !== 'booleano' && 'mb-1.5 block')}>{rotulo(c.nome)}{c.obrigatorio && <b className="text-perigo"> *</b>}</span>
                <Entrada c={c} valor={paraInput(c, valores[c.nome])} opcoes={opcoes} />
              </label>
            ))}
          </div>
          {erro && <p className="mt-4 rounded-xl border border-perigo/40 bg-perigo/10 p-3 text-[13px] text-rose-200">{erro}</p>}
          <div className="mt-6 flex items-center justify-between gap-3">
            {edicao && podeApagar ? <button type="button" onClick={apagar} disabled={ocupado} className="btn btn-perigo">Apagar</button> : <span />}
            <div className="flex gap-3">
              <button type="button" onClick={() => ref.current?.close()} className="btn btn-ghost">Cancelar</button>
              <button type="submit" disabled={ocupado} className="btn">{ocupado ? 'Salvando…' : edicao ? 'Salvar' : 'Criar'}</button>
            </div>
          </div>
        </form>
      </dialog>
    </>
  );
}

export const BotaoNovo = ({ children = 'Novo', ...p }: Omit<Parameters<typeof Abrir>[0], 'children' | 'className' | 'titulo'> & { children?: ReactNode; titulo?: string }) => (
  <Abrir {...p} titulo={p.titulo ?? 'Novo registro'} className="btn flex items-center gap-1.5"><Plus size={16} />{children}</Abrir>
);
