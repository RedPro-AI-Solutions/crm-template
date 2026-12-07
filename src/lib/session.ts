import { headers } from 'next/headers';
import { cache } from 'react';
import { autenticarHeaders } from './auth';
import { pool } from './db';

/** Sessão do usuário para páginas (server components). Lança HttpError 401/403 se não autorizado. */
export const sessaoAtual = cache(async () => {
  const s = await autenticarHeaders(await headers());
  const usuario = s.usuarioId
    ? (await pool.query('select id, nome, apelido, email from usuarios where id = $1', [s.usuarioId])).rows[0]
    : { id: null, nome: 'Acesso aberto', apelido: 'usuário', email: null };   // modo sem login
  return { ...s, usuario };
});
