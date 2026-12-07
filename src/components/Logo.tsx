/** Marca do painel. Troque o nome (e, se quiser, coloque uma imagem em /public) para o seu cliente. */
export const NOME_APP = process.env.NEXT_PUBLIC_APP_NAME || 'CRM';

export function Logo({ height = 40 }: { height?: number }) {
  return (
    <div className="flex items-center gap-2.5" aria-label={NOME_APP}>
      <span className="inline-flex items-center justify-center rounded-xl font-bold text-white"
        style={{ height, width: height, fontSize: height * 0.45, background: 'linear-gradient(135deg,#2563eb,#8b5cf6)' }}>{NOME_APP.trim()[0]?.toUpperCase()}</span>
      <span className="font-semibold tracking-tight" style={{ fontSize: Math.round(height * 0.45) }}>{NOME_APP}</span>
    </div>
  );
}
