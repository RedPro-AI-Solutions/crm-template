import { Logo } from '@/components/Logo';
import { BottomNav, SideNav } from '@/components/Nav';
import { Avatar } from '@/components/ui';
import { HttpError } from '@/lib/auth';
import { sessaoAtual } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  let sessao;
  try { sessao = await sessaoAtual(); }
  catch (e) {
    const msg = e instanceof HttpError ? e.message : 'erro ao autenticar';
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="glass max-w-md p-8 text-center">
          <Logo />
          <h1 className="mt-6 text-xl font-semibold">Acesso restrito</h1>
          <p className="mt-2 text-sm text-mute">{msg}. Entre com o e-mail de um usuário cadastrado.</p>
        </div>
      </main>
    );
  }
  const { usuario } = sessao;
  return (
    <div className="mx-auto flex max-w-[1500px] gap-6 p-4 pb-28 lg:p-6">
      <aside className="glass sticky top-6 hidden h-[calc(100vh-3rem)] w-[250px] shrink-0 flex-col justify-between p-5 lg:flex">
        <div><Logo height={44} /><SideNav /></div>
        <div className="glass-sub flex items-center gap-3 p-3">
          <Avatar apelido={usuario.apelido} />
          <div className="min-w-0"><div className="truncate text-[13px] font-semibold">{usuario.nome}</div><div className="truncate text-[11px] text-mute">Usuário</div></div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mb-4 flex items-center justify-between lg:hidden"><Logo /><Avatar apelido={usuario.apelido} /></div>
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
