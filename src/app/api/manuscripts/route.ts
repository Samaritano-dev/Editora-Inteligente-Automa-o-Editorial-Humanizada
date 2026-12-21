import { randomBytes } from "node:crypto";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { isEditor, json, unauthorized } from "@/lib/auth";
import { enqueue } from "@/lib/worker";

const submission = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  title: z.string().trim().min(1).max(200),
  genre: z.string().trim().max(80).optional(),
  synopsis: z.string().trim().min(50).max(5_000),
  excerpt: z.string().trim().min(200).max(30_000),
});

export async function POST(req: Request) {
  const parsed = submission.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Dados inválidos", issues: parsed.error.flatten().fieldErrors }, 400);
  const v = parsed.data;
  const trackingCode = randomBytes(6).toString("hex").toUpperCase();
  const [author] = await db().insert(t.authors).values({ name: v.name, email: v.email })
    .onConflictDoUpdate({ target: t.authors.email, set: { name: v.name } }).returning();
  const [m] = await db().insert(t.manuscripts).values({
    authorId: author.id, title: v.title, genre: v.genre, synopsis: v.synopsis, excerpt: v.excerpt, trackingCode,
  }).returning();
  await db().insert(t.manuscriptEvents).values({ manuscriptId: m.id, toStatus: "received", actor: "author" });
  await enqueue("triage", m.id);
  return json({ trackingCode }, 201);
}

export async function GET(req: Request) {
  if (!isEditor(req)) return unauthorized();
  const rows = await db().select().from(t.manuscripts).orderBy(desc(t.manuscripts.createdAt)).limit(200);
  return json(rows.map(({ excerpt, ...r }) => r));
}
