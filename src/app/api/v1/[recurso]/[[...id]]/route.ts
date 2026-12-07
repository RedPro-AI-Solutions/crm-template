import { autenticar, HttpError } from '@/lib/auth';
import { apagar, atualizar, criar, json, listar, obter, tratarErro } from '@/lib/crud';
import { RECURSOS } from '@/lib/recursos';

type Ctx = { params: Promise<{ recurso: string; id?: string[] }> };

async function resolver(req: Request, ctx: Ctx) {
  const s = await autenticar(req);
  const { recurso, id } = await ctx.params;
  const r = RECURSOS[recurso];
  if (!r) throw new HttpError(404, 'recurso desconhecido');
  if (id && (id.length > 1 || !/^\d+$/.test(id[0]))) throw new HttpError(404, 'id inválido');
  return { s, r, id: id ? Number(id[0]) : undefined };
}

export async function GET(req: Request, ctx: Ctx) {
  try {
    const { r, id } = await resolver(req, ctx);
    return json(id ? await obter(r, id) : await listar(r, new URL(req.url)));
  } catch (e) { return tratarErro(e); }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    const { s, r, id } = await resolver(req, ctx);
    if (id) throw new HttpError(405, 'use PATCH para atualizar');
    return json(await criar(r, s, await req.json()), 201);
  } catch (e) { return tratarErro(e); }
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const { s, r, id } = await resolver(req, ctx);
    if (!id) throw new HttpError(405, 'informe o id');
    return json(await atualizar(r, s, id, await req.json()));
  } catch (e) { return tratarErro(e); }
}

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    const { s, r, id } = await resolver(req, ctx);
    if (!id) throw new HttpError(405, 'informe o id');
    await apagar(r, s, id);
    return json({ ok: true });
  } catch (e) { return tratarErro(e); }
}
