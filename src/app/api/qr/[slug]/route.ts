import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { json } from "@/lib/auth";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const [q] = await db().select({ title: t.qrExperiences.title, body: t.qrExperiences.body }).from(t.qrExperiences).where(eq(t.qrExperiences.slug, slug));
  return q ? json(q) : json({ error: "Não encontrado" }, 404);
}
