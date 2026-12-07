import type { ReactNode } from 'react';
import Link from 'next/link';

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export function Card({ title, subtitle, action, children, className }: {
  title?: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={cn('glass p-5 sm:p-6', className)}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[17px] font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[13px] text-mute">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** Sparkline em SVG: linha com área em gradiente. */
export function Spark({ data, cor = '#38bdf8', className }: { data: number[]; cor?: string; className?: string }) {
  const w = 120, h = 40, p = 3;
  const max = Math.max(...data, 1), min = Math.min(...data, 0), span = max - min || 1;
  const plano = data.every(v => v === data[0]);   // série constante: linha no meio, sem bloco
  const pts = data.map((v, i) => [p + (i * (w - 2 * p)) / Math.max(data.length - 1, 1), plano ? h / 2 : h - p - ((v - min) / span) * (h - 2 * p)]);
  const linha = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const id = `g${cor.replace('#', '')}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={cor} stopOpacity=".45" /><stop offset="1" stopColor={cor} stopOpacity="0" /></linearGradient></defs>
      {!plano && <path d={`${linha} L${w - p},${h} L${p},${h} Z`} fill={`url(#${id})`} />}
      <path d={linha} fill="none" stroke={cor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 5px ${cor})` }} />
    </svg>
  );
}

export function Kpi({ label, valor, nota, serie, cor = '#38bdf8', tom, href }: {
  label: string; valor: string | number; nota?: string; serie?: number[]; cor?: string; tom?: 'perigo' | 'ok'; href?: string;
}) {
  const conteudo = (
    <>
      <div className="text-[13px] font-medium text-mute">{label}</div>
      <div className="flex items-end justify-between gap-2">
        <div>
          <div className={cn('text-[34px] font-semibold leading-none tracking-tight glow-text', tom === 'perigo' && 'text-perigo')}>{valor}</div>
          {nota && <div className={cn('mt-2 text-[12px]', tom === 'ok' ? 'text-ok' : 'text-mute')}>{nota}</div>}
        </div>
        {serie && <Spark data={serie} cor={cor} className="h-11 w-[46%] max-w-[130px]" />}
      </div>
    </>
  );
  const className = cn('glass glass-flat flex min-h-[132px] flex-col justify-between p-5', href && 'cursor-pointer transition-opacity hover:opacity-80');
  if (href) return <Link href={href} className={className}>{conteudo}</Link>;
  return <div className={className}>{conteudo}</div>;
}

/** Anel de progresso com gradiente (como o "Performance Overview" da referência). */
export function Ring({ pct, label, sub, size = 168 }: { pct: number; label?: string; sub?: string; size?: number }) {
  const r = 52, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#38bdf8" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient></defs>
        <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(120,150,255,.14)" strokeWidth="11" />
        <circle cx="64" cy="64" r={r} fill="none" stroke="url(#ringg)" strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${(c * v) / 100} ${c}`} style={{ filter: 'drop-shadow(0 0 8px rgba(96,165,250,.7))' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="text-[34px] font-semibold leading-none glow-text">{label ?? `${v}%`}</div>
        {sub && <div className="mt-1 text-[12px] text-mute">{sub}</div>}
      </div>
    </div>
  );
}

export function Donut({ fatias, centro, sub }: { fatias: { rotulo: string; valor: number; cor: string }[]; centro: string | number; sub?: string }) {
  const total = fatias.reduce((s, f) => s + f.valor, 0) || 1, r = 48, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative h-[132px] w-[132px] shrink-0">
        <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
          <circle cx="64" cy="64" r={r} fill="none" stroke="rgba(120,150,255,.12)" strokeWidth="14" />
          {fatias.filter(f => f.valor > 0).map(f => {
            const len = (f.valor / total) * c, el = (
              <circle key={f.rotulo} cx="64" cy="64" r={r} fill="none" stroke={f.cor} strokeWidth="14"
                strokeDasharray={`${Math.max(len - 3, 0)} ${c}`} strokeDashoffset={-acc} strokeLinecap="round" />);
            acc += len; return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-[28px] font-semibold leading-none">{centro}</div>
          {sub && <div className="mt-1 text-[11px] text-mute">{sub}</div>}
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2 text-[13px]">
        {fatias.map(f => (
          <li key={f.rotulo} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 truncate"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f.cor, boxShadow: `0 0 8px ${f.cor}` }} />{f.rotulo}</span>
            <span className="text-mute">{f.valor}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Bar({ pct, cor = 'linear-gradient(90deg,#3b82f6,#38bdf8)' }: { pct: number; cor?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(120,150,255,.14)]">
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, pct))}%`, background: cor, boxShadow: '0 0 10px rgba(56,189,248,.6)' }} />
    </div>
  );
}

const TONS: Record<string, string> = {
  azul: 'bg-azul/15 text-sky-300 border-azul/30', violeta: 'bg-violeta/15 text-violet-300 border-violeta/30',
  ok: 'bg-ok/15 text-emerald-300 border-ok/30', aviso: 'bg-aviso/15 text-amber-300 border-aviso/30',
  perigo: 'bg-perigo/15 text-rose-300 border-perigo/30', neutro: 'bg-white/5 text-mute border-white/10',
};
export function Badge({ children, tom = 'neutro' }: { children: ReactNode; tom?: keyof typeof TONS }) {
  return <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium', TONS[tom])}>{children}</span>;
}

/** Inicial do apelido do usuário. */
export function Avatar({ apelido, className }: { apelido: string; className?: string }) {
  const ini = apelido.trim()[0]?.toUpperCase() ?? '?';
  return (
    <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold text-white', className)}
      style={{ background: 'linear-gradient(135deg,#2563eb,#8b5cf6)', boxShadow: '0 0 0 2px rgba(255,255,255,.12), 0 6px 16px -6px rgba(99,102,241,.8)' }}>{ini}</span>
  );
}

export const Vazio = ({ children }: { children: ReactNode }) => <p className="py-6 text-center text-[13px] text-faint">{children}</p>;
