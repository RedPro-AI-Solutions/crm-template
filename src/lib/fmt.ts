export const brl = (centavos: number, moeda: 'BRL' | 'USD' = 'BRL') =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(centavos / 100);
export const brlCurto = (c: number) => (c >= 100_000_00 ? `R$ ${(c / 100_000_00).toFixed(1).replace('.', ',')} mi` : c >= 1_000_00 ? `R$ ${(c / 1_000_00).toFixed(1).replace('.', ',')} mil` : brl(c));
const TZ = 'America/Sao_Paulo';
const SO_DATA = /^\d{4}-\d{2}-\d{2}$/;
// 'YYYY-MM-DD' é um dia de calendário: formata em UTC para não recuar um dia no fuso de São Paulo.
export const dataBR = (d: string | Date) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: typeof d === 'string' && SO_DATA.test(d) ? 'UTC' : TZ, day: '2-digit', month: 'short' }).format(new Date(d)).replace('.', '');
export const hora = (d: string | Date) => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(d));
export const dataHoraBR = (d: string | Date) => `${dataBR(d)} ${hora(d)}`;
export const diaISO = (d: string | Date) => (typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10));
export const saudacao = () => {
  const h = Number(new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', hour12: false }).format(new Date()));
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
};
export const iniciais = (apelido: string) => apelido.trim()[0]?.toUpperCase() ?? '?';   // B, R, F, T, N

/** Texto de markdown simples → texto corrido (tira ** e transforma "- " em marcador), para prévias. */
export const limpaMd = (t: string) => t.replace(/\*\*/g, '').replace(/(^|\s)- /g, '$1• ').replace(/\s+/g, ' ').trim();
