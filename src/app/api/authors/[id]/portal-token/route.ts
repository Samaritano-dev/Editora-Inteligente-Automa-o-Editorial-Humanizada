import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { hashToken, isEditor, json, unauthorized } from "@/lib/auth";

// Gera (ou troca) o link secreto do autor. O token só aparece nesta resposta.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isEditor(req)) return unauthorized();
  const { id } = await ctx.params;
  const token = randomBytes(24).toString("hex");
  const r = await db().update(t.authors).set({ portalTokenHash: hashToken(token) }).where(eq(t.authors.id, id)).returning({ id: t.authors.id });
  return r.length ? json({ token }) : json({ error: "Autor não encontrado" }, 404);
}
