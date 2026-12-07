'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, LayoutDashboard, Users } from 'lucide-react';
import { cn } from './ui';

export const ITENS = [
  { href: '/dashboard', rotulo: 'Dashboard', Icone: LayoutDashboard },
  { href: '/crm', rotulo: 'CRM', Icone: Users },
  { href: '/auditoria', rotulo: 'Auditoria', Icone: Activity },
] as const;

const ativo = (path: string, href: string) => path.startsWith(href);

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="mt-6 flex flex-col gap-1">
      {ITENS.map(({ href, rotulo, Icone }) => (
        <Link key={href} href={href} prefetch={false}
          className={cn('flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[14px] font-medium transition-colors',
            ativo(path, href) ? 'pill-ativo text-white' : 'text-mute hover:bg-white/5 hover:text-ink')}>
          <Icone size={18} strokeWidth={1.8} />{rotulo}
        </Link>
      ))}
    </nav>
  );
}

/** Barra flutuante inferior no celular. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="glass fixed inset-x-4 bottom-4 z-40 flex items-center justify-around rounded-[22px] px-2 py-2 lg:hidden">
      {ITENS.map(({ href, rotulo, Icone }) => (
        <Link key={href} href={href} prefetch={false} aria-label={rotulo}
          className={cn('flex h-11 w-11 items-center justify-center rounded-2xl transition-colors', ativo(path, href) ? 'pill-ativo text-white' : 'text-mute')}>
          <Icone size={20} strokeWidth={1.8} />
        </Link>
      ))}
    </nav>
  );
}
