import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { json } from "@/lib/auth";

// Público: devolve só título e status. O código tem 48 bits aleatórios.
export async function GET(_: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const [m] = await db().select({ title: t.manuscripts.title, status: t.manuscripts.status, updatedAt: t.manuscripts.updatedAt })
    .from(t.manuscripts).where(eq(t.manuscripts.trackingCode, code.toUpperCase()));
  return m ? json(m) : json({ error: "Código não encontrado" }, 404);
}
