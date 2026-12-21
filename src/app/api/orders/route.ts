import { sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { json } from "@/lib/auth";

const order = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  items: z.array(z.object({ slug: z.string(), quantity: z.number().int().min(1).max(50) })).min(1).max(20),
});

export async function POST(req: Request) {
  const p = order.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Dados inválidos" }, 400);
  try {
    const id = await db().transaction(async (tx) => {
      const lines: { bookId: string; quantity: number; unitPriceCents: number }[] = [];
      for (const it of p.data.items) {
        // O preço vem do banco, nunca do cliente; o UPDATE condicional impede estoque negativo.
        const [b] = await tx.update(t.books).set({ stock: sql`${t.books.stock} - ${it.quantity}` })
          .where(sql`${t.books.slug} = ${it.slug} AND ${t.books.published} AND ${t.books.stock} >= ${it.quantity}`)
          .returning({ id: t.books.id, price: t.books.priceCents });
        if (!b) throw new Error(`Indisponível: ${it.slug}`);
        lines.push({ bookId: b.id, quantity: it.quantity, unitPriceCents: b.price });
      }
      const total = lines.reduce((a, l) => a + l.unitPriceCents * l.quantity, 0);
      const [o] = await tx.insert(t.orders).values({ customerName: p.data.name, customerEmail: p.data.email, totalCents: total }).returning();
      await tx.insert(t.orderItems).values(lines.map((l) => ({ ...l, orderId: o.id })));
      return o.id;
    });
    return json({ orderId: id }, 201);
  } catch (e) {
    return json({ error: (e as Error).message }, 409);
  }
}
