import { z } from 'zod';
import { autenticar } from '@/lib/auth';
import { json, tratarErro } from '@/lib/crud';
import { RECURSOS } from '@/lib/recursos';

/** Descreve os recursos (JSON Schema + filtros). Útil para agentes e integrações gerarem ferramentas a partir daqui. */
export async function GET(req: Request) {
  try {
    await autenticar(req);
    const strip = (o: object) => { const { $schema, ...rest } = o as Record<string, unknown>; return rest; };
    return json(Object.fromEntries(Object.entries(RECURSOS).map(([nome, r]) => [nome, {
      filtros: r.filtros,
      somente_leitura_para_agente: !!r.agenteSomenteLeitura,
      criar: strip(z.toJSONSchema(r.schema, { io: 'input' })),
      atualizar: strip(z.toJSONSchema(r.schema.partial(), { io: 'input' })),
    }])));
  } catch (e) { return tratarErro(e); }
}
