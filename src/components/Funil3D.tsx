// Funil em 3D feito só com CSS (perspectiva + camadas trapezoidais). Sem dependências.
type Camada = { rotulo: string; qtd: number; cor: string; nota?: string };

export function Funil3D({ camadas }: { camadas: Camada[] }) {
  const n = camadas.length;
  const topo = 100, base = 26;                               // largura (%) da primeira e da última camada
  const larg = (i: number) => topo - ((topo - base) * i) / n;
  return (
    <div className="flex items-center gap-4">
      <div className="min-w-0 flex-1" style={{ perspective: '900px' }}>
        <div style={{ transform: 'rotateX(38deg)', transformStyle: 'preserve-3d' }} className="mx-auto w-full max-w-[420px]">
          {camadas.map((c, i) => {
            const a = larg(i), b = larg(i + 1);
            const inset = ((a - b) / 2 / a) * 100;           // quanto a base da camada encolhe em relação ao topo
            return (
              <div key={c.rotulo} className="relative mx-auto" style={{ width: `${a}%`, height: 54, marginTop: i ? -4 : 0 }}>
                <div className="absolute inset-0 flex items-center justify-center text-[20px] font-semibold text-white"
                  style={{
                    clipPath: `polygon(0 0, 100% 0, ${100 - inset}% 100%, ${inset}% 100%)`,
                    background: `linear-gradient(180deg, ${c.cor}, ${c.cor}99)`,
                    boxShadow: `inset 0 2px 0 #ffffff55`,
                    filter: `drop-shadow(0 10px 6px #00000066)`,
                    transform: `translateZ(${(n - i) * 6}px)`,
                  }}>
                  {c.qtd}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <ul className="shrink-0 space-y-[14px] text-[12px]">
        {camadas.map(c => (
          <li key={c.rotulo} className="flex h-[40px] flex-col justify-center leading-tight">
            <span className="flex items-center gap-1.5 font-medium"><i className="inline-block h-2 w-2 rounded-full" style={{ background: c.cor }} />{c.rotulo}</span>
            {c.nota && <span className="pl-3.5 text-faint">{c.nota}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
