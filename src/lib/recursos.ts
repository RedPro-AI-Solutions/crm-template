import { z } from 'zod';

const id = z.number().int().positive();
const ts = z.iso.datetime({ offset: true });
const centavos = z.number().int().min(0);

export type Recurso = {
  tabela: string;
  schema: z.ZodObject;          // campos graváveis (create); update usa .partial()
  ordem: string;
  filtros: string[];            // colunas aceitas como ?coluna=valor na listagem
  agentePodeApagar?: boolean;   // padrão: só humanos apagam
  agenteSomenteLeitura?: boolean; // o agente lista, mas não cria nem altera
};

const BRUTO: Record<string, Recurso> = {
  usuarios: {
    tabela: 'usuarios', ordem: 'nome', filtros: ['ativo', 'apelido'], agenteSomenteLeitura: true,
    schema: z.object({ nome: z.string().min(1), apelido: z.string().min(1), email: z.email().nullish(), telefone: z.string().nullish(), ativo: z.boolean() }),
  },
  produtos: {
    tabela: 'produtos', ordem: 'nome', filtros: ['status', 'slug'],
    schema: z.object({ slug: z.string().min(1), nome: z.string().min(1), descricao: z.string().nullish(),
      status: z.enum(['ideia', 'em_desenvolvimento', 'producao', 'pausado', 'encerrado']) }),
  },
  contatos: {
    tabela: 'contatos', ordem: 'nome', filtros: ['empresa'],
    schema: z.object({ nome: z.string().min(1), empresa: z.string().nullish(), email: z.string().nullish(), telefone: z.string().nullish(), notas: z.string().nullish() }),
  },
  leads: {
    tabela: 'leads', ordem: 'updated_at desc', filtros: ['etapa', 'produto_id', 'responsavel_usuario_id', 'contato_id'],
    schema: z.object({
      contato_id: id, produto_id: id.nullish(),
      etapa: z.enum(['novo', 'contatado', 'qualificado', 'proposta', 'negociacao', 'ganho', 'perdido']),
      valor_estimado_centavos: centavos.nullish(), responsavel_usuario_id: id.nullish(), origem: z.string().nullish(), motivo_perda: z.string().nullish(),
    }),
  },
  interacoes: {
    tabela: 'interacoes', ordem: 'ocorrida_em desc', filtros: ['lead_id', 'contato_id', 'tipo'],
    schema: z.object({ lead_id: id.nullish(), contato_id: id, tipo: z.enum(['ligacao', 'whatsapp', 'email', 'reuniao', 'nota']), resumo: z.string().min(1), ocorrida_em: ts }),
  },
};

// Campos com valor padrão no banco: opcionais na criação (omitidos não são enviados).
const PADRAO: Record<string, string[]> = {
  usuarios: ['ativo'], produtos: ['status'], leads: ['etapa'], interacoes: ['ocorrida_em'],
};

export const RECURSOS: Record<string, Recurso> = Object.fromEntries(
  Object.entries(BRUTO).map(([k, r]) => {
    const mask = Object.fromEntries((PADRAO[k] ?? []).map(c => [c, true as const]));
    return [k, { ...r, schema: r.schema.partial(mask as never) }];
  }),
);
