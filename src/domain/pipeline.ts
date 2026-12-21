/** Esteira editorial: estados permitidos de um original, do envio à publicação. */
export const STAGES = [
  "received", "triage", "review", "contract", "editing", "proofing", "production", "published",
] as const;
export type Stage = (typeof STAGES)[number];
export type Terminal = "rejected" | "withdrawn";
export type Status = Stage | Terminal;

const NEXT: Record<Status, Status[]> = {
  received: ["triage", "rejected", "withdrawn"],
  triage: ["review", "rejected", "withdrawn"],
  review: ["contract", "rejected", "withdrawn"],
  contract: ["editing", "withdrawn"],
  editing: ["proofing", "withdrawn"],
  proofing: ["editing", "production", "withdrawn"], // prova pode voltar à edição
  production: ["published", "proofing"],
  published: [],
  rejected: [],
  withdrawn: [],
};

export const canTransition = (from: Status, to: Status) => NEXT[from]?.includes(to) ?? false;

export function transition(from: Status, to: Status): Status {
  if (!canTransition(from, to)) throw new Error(`Transição inválida: ${from} -> ${to}`);
  return to;
}

export const nextStatuses = (from: Status) => NEXT[from] ?? [];
export const isTerminal = (s: Status) => NEXT[s].length === 0;
