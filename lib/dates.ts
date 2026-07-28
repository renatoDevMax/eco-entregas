/** Converte YYYY-MM-DD para início/fim do dia em UTC (calendário estável local ↔ Vercel). */
export function dayBounds(dateStr: string, end = false) {
  const [year, month, day] = dateStr.split("-").map(Number);
  if (!year || !month || !day) {
    throw new Error("Data inválida");
  }

  if (end) {
    return new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));
  }

  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
}

export function todayInputValue() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Converte Date/ISO para YYYY-MM-DD do calendário da entrega.
 * Usa o prefixo da ISO ou componentes UTC — evita o "dia a menos"
 * quando a data foi salva à meia-noite UTC (ex.: Vercel) e o cliente
 * está em UTC-3.
 */
export function dateToInputValue(value: Date | string) {
  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return todayInputValue();

  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatBrDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}

export function sanitizeWhatsApp(contato: string) {
  const digits = contato.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("55")) return digits;
  return `55${digits}`;
}
