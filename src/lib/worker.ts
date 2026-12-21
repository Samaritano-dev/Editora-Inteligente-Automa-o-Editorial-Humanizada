import { and, eq, sql } from "drizzle-orm";
import { db, t } from "@/db";
import { runAgent, AGENTS, type AgentKey } from "@/ai/agents";
import { getProvider } from "@/ai/provider";
import { onFailure, PRIORITY_ORDER } from "@/domain/queue";
import { transition, type Status } from "@/domain/pipeline";
import { publisher } from "@/config/publisher";
import { shiftAt } from "@/domain/shifts";

const STUCK_MINUTES = 15;

/** Tarefa "running" há mais de 15 min (processo caiu) volta à fila. */
export async function recoverStuck() {
  await db().update(t.agentTasks).set({ status: "queued" }).where(
    and(eq(t.agentTasks.status, "running"), sql`${t.agentTasks.startedAt} < now() - make_interval(mins => ${STUCK_MINUTES})`),
  );
}

/** Pega a próxima tarefa com trava atômica (SKIP LOCKED): duas execuções nunca pegam a mesma. */
async function claim(agentKeys: string[]) {
  if (!agentKeys.length) return undefined;
  const rows = await db().execute(sql`
    UPDATE agent_tasks SET status='running', started_at=now(), attempts=attempts+1
    WHERE id = (
      SELECT id FROM agent_tasks
      WHERE status='queued' AND run_after <= now() AND agent IN (${sql.join(agentKeys.map((k) => sql`${k}`), sql`, `)})
      ORDER BY CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END, created_at
      FOR UPDATE SKIP LOCKED LIMIT 1)
    RETURNING id, agent, kind, payload, attempts`);
  return rows[0] as { id: string; agent: AgentKey; payload: { manuscriptId: string }; attempts: number } | undefined;
}

/** Faz UMA unidade de trabalho do turno atual. Chamado pelo cron a cada poucos minutos. */
export async function tick(now = new Date()) {
  await recoverStuck();
  const shift = shiftAt(publisher.timezone, now);
  const keys = (Object.keys(AGENTS) as AgentKey[]).filter((k) => AGENTS[k].shift === shift.id);
  const task = await claim(keys);
  if (!task) return { shift: shift.id, ran: false as const };
  try {
    const [m] = await db().select().from(t.manuscripts).where(eq(t.manuscripts.id, task.payload.manuscriptId));
    if (!m) throw new Error("Original não encontrado");
    const opinion = await runAgent(task.agent, m, getProvider());
    await db().insert(t.reviews).values({
      manuscriptId: m.id, reviewer: `agent:${task.agent}`, scores: { overall: opinion.score },
      recommendation: opinion.recommendation, comments: `${opinion.summary}\n\n${opinion.notes}`,
    });
    // A IA só sugere: avançar o original é decisão humana, exceto a triagem inicial.
    if (task.agent === "triage" && m.status === "received") {
      const to = transition(m.status as Status, "triage");
      await db().update(t.manuscripts).set({ status: to, updatedAt: new Date() }).where(eq(t.manuscripts.id, m.id));
      await db().insert(t.manuscriptEvents).values({ manuscriptId: m.id, fromStatus: m.status, toStatus: to, actor: `agent:${task.agent}` });
    }
    await db().update(t.agentTasks).set({ status: "done", result: opinion, error: null }).where(eq(t.agentTasks.id, task.id));
    return { shift: shift.id, ran: true as const, task: task.id };
  } catch (e) {
    const out = onFailure(task.attempts, now);
    await db().update(t.agentTasks).set({ status: out.status, runAfter: out.runAfter ?? undefined, error: String(e).slice(0, 500) })
      .where(eq(t.agentTasks.id, task.id));
    return { shift: shift.id, ran: true as const, task: task.id, failed: out.status };
  }
}

export const enqueue = (agent: AgentKey, manuscriptId: string, priority: keyof typeof PRIORITY_ORDER = "normal") =>
  db().insert(t.agentTasks).values({ agent, kind: "manuscript", priority, payload: { manuscriptId } });

