/**
 * Fuso operacional EcoClean (Paraná / Brasil).
 * America/Sao_Paulo = UTC−3 (sem horário de verão desde 2019).
 */
export const ECOCLEAN_TIMEZONE = "America/Sao_Paulo";

const HORA_INICIO = 8; // 08:00 incluso
const HORA_FIM = 18; // 18:00 incluso

function partesHorarioBrasil(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: ECOCLEAN_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
  };
}

/**
 * Aceita apenas pontos entre 08:00 e 18:00 no horário de Brasília/Paraná.
 * Fora desse intervalo o histórico não deve ser gravado.
 */
export function isHorarioComercialBrasil(date: Date): boolean {
  if (Number.isNaN(date.getTime())) return false;

  const { hour, minute } = partesHorarioBrasil(date);
  const minutosDoDia = hour * 60 + minute;
  const inicio = HORA_INICIO * 60;
  const fim = HORA_FIM * 60;

  return minutosDoDia >= inicio && minutosDoDia <= fim;
}

/** YYYY-MM-DD no calendário de America/Sao_Paulo (não UTC da Vercel). */
export function dateToBrazilInputValue(date: Date): string {
  const { year, month, day } = partesHorarioBrasil(date);
  return `${year}-${month}-${day}`;
}
