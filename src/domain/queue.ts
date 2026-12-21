/** Regras puras da fila de tarefas dos agentes. */
export const MAX_ATTEMPTS = 3;
export const RETRY_MINUTES = 30;

export type Priority = "urgent" | "high" | "normal" | "low";
export const PRIORITY_ORDER: Record<Priority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

/** Espera linear: 30 min na 1ª falha, 60 min na 2ª. */
export const retryDelayMinutes = (attempt: number) => RETRY_MINUTES * attempt;

export type FailureOutcome = { status: "queued" | "blocked"; runAfter: Date | null };

export function onFailure(attempt: number, now: Date = new Date()): FailureOutcome {
  if (attempt >= MAX_ATTEMPTS) return { status: "blocked", runAfter: null };
  return { status: "queued", runAfter: new Date(now.getTime() + retryDelayMinutes(attempt) * 60_000) };
}

export function compareTasks(a: { priority: Priority; createdAt: Date }, b: { priority: Priority; createdAt: Date }) {
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.getTime() - b.createdAt.getTime();
}
