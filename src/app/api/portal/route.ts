import { eq } from "drizzle-orm";
import { db, t } from "@/db";
import { bearer, hashToken, json } from "@/lib/auth";

export async function GET(req: Request) {
  const token = bearer(req);
  if (!token) return json({ error: "Não autorizado" }, 401);
  const [a] = await db().select({ id: t.authors.id, name: t.authors.name }).from(t.authors).where(eq(t.authors.portalTokenHash, hashToken(token)));
  if (!a) return json({ error: "Não autorizado" }, 401);
  const [manuscripts, statements] = await Promise.all([
    db().select({ title: t.manuscripts.title, status: t.manuscripts.status, trackingCode: t.manuscripts.trackingCode })
      .from(t.manuscripts).where(eq(t.manuscripts.authorId, a.id)),
    db().select().from(t.royaltyStatements).where(eq(t.royaltyStatements.authorId, a.id)),
  ]);
  return json({ author: a.name, manuscripts, statements });
}
