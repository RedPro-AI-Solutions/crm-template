import { z } from 'zod';
import { RECURSOS } from './recursos';

export type Campo = {
  nome: string; tipo: 'texto' | 'longo' | 'numero' | 'dinheiro' | 'data' | 'datahora' | 'booleano' | 'lista' | 'enum' | 'ref';
  obrigatorio: boolean; anulavel: boolean; opcoes?: string[]; ref?: string;
};

const LONGOS = new Set(['descricao', 'resumo', 'notas', 'motivo_perda']);
const REFS: Record<string, string> = {
  responsavel_usuario_id: 'usuarios', produto_id: 'produtos', contato_id: 'contatos', lead_id: 'leads',
};

type JS = { type?: string; format?: string; enum?: string[]; anyOf?: JS[]; items?: unknown };
const desembrulhar = (p: JS): JS => (p.anyOf ? (p.anyOf.find(x => x.type !== 'null') ?? p) : p);

/** Campos do formulário de um recurso, derivados do mesmo schema zod que valida a API. */
export function camposDe(recurso: string): Campo[] {
  const r = RECURSOS[recurso];
  const js = z.toJSONSchema(r.schema, { io: 'input' }) as { properties: Record<string, JS>; required?: string[] };
  const obrig = new Set(js.required ?? []);
  return Object.entries(js.properties).map(([nome, bruto]) => {
    const p = desembrulhar(bruto);
    const base = { nome, obrigatorio: obrig.has(nome), anulavel: !!bruto.anyOf?.some(x => x.type === 'null') };
    if (REFS[nome]) return { ...base, tipo: 'ref' as const, ref: REFS[nome] };
    if (p.enum) return { ...base, tipo: 'enum' as const, opcoes: p.enum };
    if (nome.endsWith('_centavos')) return { ...base, tipo: 'dinheiro' as const };
    if (p.type === 'boolean') return { ...base, tipo: 'booleano' as const };
    if (p.type === 'array') return { ...base, tipo: 'lista' as const };
    if (p.type === 'number' || p.type === 'integer') return { ...base, tipo: 'numero' as const };
    if (p.format === 'date') return { ...base, tipo: 'data' as const };
    if (p.format === 'date-time') return { ...base, tipo: 'datahora' as const };
    return { ...base, tipo: LONGOS.has(nome) ? ('longo' as const) : ('texto' as const) };
  });
}
