import { timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { pool, type Ator } from './db';

export class HttpError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}

export type Sessao = Ator & { usuarioId: number | null };

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

/**
 * Resolve quem está chamando.
 *  - Agente/integração: `Authorization: Bearer <API_TOKEN>` (+ `X-Origem` opcional).
 *  - Usuário: JWT do Cloudflare Access (`Cf-Access-Jwt-Assertion`); o e-mail precisa estar em `usuarios` (ativo).
 *  - Dev: `DEV_USER_EMAIL` (ignorado em produção). Teste em rede fechada: `AUTH_DESATIVADA=1`.
 */
export const autenticar = (req: Request) => autenticarHeaders(req.headers);

export async function autenticarHeaders(h: Headers): Promise<Sessao> {
  const bearer = h.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (bearer) {
    const esperado = process.env.API_TOKEN;
    if (esperado && esperado.length >= 32 && safeEq(bearer, esperado)) {
      return { ator: 'agente', tipo: 'agente', origem: h.get('x-origem')?.slice(0, 200) ?? null, usuarioId: null };
    }
    throw new HttpError(401, 'token inválido');
  }

  if (process.env.AUTH_DESATIVADA === '1') {
    return { ator: 'acesso-aberto', tipo: 'humano', origem: 'ui', usuarioId: null };
  }

  let email: string | undefined;
  const prod = process.env.NODE_ENV === 'production';
  if (!prod && process.env.DEV_USER_EMAIL) {
    email = process.env.DEV_USER_EMAIL;
  } else {
    const jwt = h.get('cf-access-jwt-assertion');
    const team = process.env.CF_ACCESS_TEAM_DOMAIN, aud = process.env.CF_ACCESS_AUD;
    if (!jwt || !team || !aud) throw new HttpError(401, 'não autenticado');
    jwks ??= createRemoteJWKSet(new URL(`https://${team}/cdn-cgi/access/certs`));
    try {
      const { payload } = await jwtVerify(jwt, jwks, { issuer: `https://${team}`, audience: aud });
      email = typeof payload.email === 'string' ? payload.email.toLowerCase() : undefined;
    } catch {
      throw new HttpError(401, 'sessão inválida');
    }
  }
  if (!email) throw new HttpError(401, 'sem e-mail na sessão');

  let r = await pool.query('select id, email from usuarios where lower(email) = lower($1) and ativo', [email]);
  // Primeiro acesso: se a tabela está vazia e o e-mail é o ADMIN_EMAIL, cria o administrador.
  const admin = process.env.ADMIN_EMAIL?.toLowerCase();
  if (!r.rowCount && admin && admin === email) {
    const vazia = (await pool.query('select 1 from usuarios limit 1')).rowCount === 0;
    if (vazia) r = await pool.query(`insert into usuarios (nome, apelido, email) values ($1, $1, $2) returning id, email`, [email.split('@')[0], email]);
  }
  if (!r.rowCount) throw new HttpError(403, 'e-mail não pertence a um usuário ativo');
  return { ator: r.rows[0].email, tipo: 'humano', origem: 'ui', usuarioId: r.rows[0].id };
}
