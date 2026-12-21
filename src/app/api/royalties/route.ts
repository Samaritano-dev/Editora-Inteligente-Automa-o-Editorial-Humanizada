import { and, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { isEditor, json, unauthorized } from "@/lib/auth";
import { calcRoyalties } from "@/domain/royalties";

const body = z.object({ bookId: z.string().uuid(), authorId: z.string().uuid(), period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/), advanceCents: z.number().int().min(0).default(0) });

export async function POST(req: Request) {
  if (!isEditor(req)) return unauthorized();
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Dados inválidos" }, 400);
  const { bookId, authorId, period, advanceCents } = p.data;
  const [link] = await db().select().from(t.bookAuthors).where(and(eq(t.bookAuthors.bookId, bookId), eq(t.bookAuthors.authorId, authorId)));
  if (!link) return json({ error: "Autor não vinculado ao livro" }, 404);
  const start = new Date(`${period}-01T00:00:00Z`);
  const end = new Date(start); end.setUTCMonth(end.getUTCMonth() + 1);
  // Só pedidos pagos ou enviados entram no cálculo.
  const rows = await db().select({ unit: t.orderItems.unitPriceCents, qty: sql<number>`sum(${t.orderItems.quantity})::int` })
    .from(t.orderItems).innerJoin(t.orders, eq(t.orders.id, t.orderItems.orderId))
    .where(and(eq(t.orderItems.bookId, bookId), sql`${t.orders.status} IN ('paid','shipped')`, gte(t.orders.createdAt, start), lt(t.orders.createdAt, end)))
    .groupBy(t.orderItems.unitPriceCents);
  const r = calcRoyalties({ sales: rows.map((x) => ({ unitPriceCents: x.unit, quantity: x.qty })), ratePercent: link.royaltyPercent, advanceCents });
  const [row] = await db().insert(t.royaltyStatements).values({ bookId, authorId, period, grossCents: r.grossCents, earnedCents: r.earnedCents, payableCents: r.payableCents }).returning();
  return json(row, 201);
}
