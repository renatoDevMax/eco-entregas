/** Formata telefone BR: (xx) xxxx - xxxx ou (xx) xxxxx - xxxx */
export function formatPhoneMask(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);

  if (!digits) return "";
  if (digits.length <= 2) return `(${digits}`;

  const ddd = digits.slice(0, 2);
  const local = digits.slice(2);

  if (local.length <= 4) {
    return `(${ddd}) ${local}`;
  }

  if (digits.length <= 10) {
    return `(${ddd}) ${local.slice(0, 4)} - ${local.slice(4)}`;
  }

  return `(${ddd}) ${local.slice(0, 5)} - ${local.slice(5)}`;
}

export function phoneDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function isValidPhone(value: string) {
  const digits = phoneDigits(value);
  if (!digits) return true;
  return digits.length === 10 || digits.length === 11;
}
