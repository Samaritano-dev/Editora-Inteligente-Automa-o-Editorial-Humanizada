import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { isEditor, json, unauthorized } from "@/lib/auth";
import { transition, type Status } from "@/domain/pipeline";

const body = z.object({ to: z.string(), note: z.string().max(1000).optional() });

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isEditor(req)) return unauthorized();
  const { id } = await ctx.params;
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Dados inválidos" }, 400);
  const [m] = await db().select().from(t.manuscripts).where(eq(t.manuscripts.id, id));
  if (!m) return json({ error: "Não encontrado" }, 404);
  let to: Status;
  try { to = transition(m.status as Status, p.data.to as Status); }
  catch (e) { return json({ error: (e as Error).message }, 409); }
  await db().update(t.manuscripts).set({ status: to, updatedAt: new Date() }).where(eq(t.manuscripts.id, id));
  await db().insert(t.manuscriptEvents).values({ manuscriptId: id, fromStatus: m.status, toStatus: to, actor: "editor", note: p.data.note });
  return json({ id, status: to });
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isEditor(req)) return unauthorized();
  const { id } = await ctx.params;
  const [m] = await db().select().from(t.manuscripts).where(eq(t.manuscripts.id, id));
  if (!m) return json({ error: "Não encontrado" }, 404);
  const [reviews, events] = await Promise.all([
    db().select().from(t.reviews).where(eq(t.reviews.manuscriptId, id)),
    db().select().from(t.manuscriptEvents).where(eq(t.manuscriptEvents.manuscriptId, id)),
  ]);
  return json({ ...m, reviews, events });
}
