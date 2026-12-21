const digits = (s: string) => s.replace(/[\s-]/g, "");

export function isValidIsbn13(raw: string): boolean {
  const s = digits(raw);
  if (!/^\d{13}$/.test(s)) return false;
  const sum = [...s].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0);
  return sum % 10 === 0;
}

export function isValidIsbn10(raw: string): boolean {
  const s = digits(raw).toUpperCase();
  if (!/^\d{9}[\dX]$/.test(s)) return false;
  const sum = [...s].reduce((a, c, i) => a + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

export const isValidIsbn = (raw: string) => isValidIsbn13(raw) || isValidIsbn10(raw);
