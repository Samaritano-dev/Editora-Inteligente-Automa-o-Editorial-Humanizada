/** Três turnos de 8h que cobrem as 24h; o da noite atravessa a meia-noite. */
export const SHIFTS = [
  { id: "morning", label: "Manhã", startHour: 6, endHour: 14 },
  { id: "afternoon", label: "Tarde", startHour: 14, endHour: 22 },
  { id: "night", label: "Noite", startHour: 22, endHour: 6 },
] as const;
export type ShiftId = (typeof SHIFTS)[number]["id"];

export function hourIn(timezone: string, at: Date): number {
  const h = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: timezone }).format(at);
  return Number(h) % 24;
}

export function shiftAt(timezone: string, at: Date = new Date()): (typeof SHIFTS)[number] {
  const h = hourIn(timezone, at);
  return SHIFTS.find((s) => (s.startHour < s.endHour ? h >= s.startHour && h < s.endHour : h >= s.startHour || h < s.endHour))!;
}
