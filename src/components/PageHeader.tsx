import type { ReactNode } from 'react';
export function PageHeader({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-[28px] font-semibold tracking-tight">{titulo}</h1>{subtitulo && <p className="mt-1 text-[14px] text-mute">{subtitulo}</p>}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}
