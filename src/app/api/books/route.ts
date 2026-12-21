import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { isEditor, json, unauthorized } from "@/lib/auth";
import { isValidIsbn } from "@/domain/isbn";

export async function GET() {
  const rows = await db().select({ slug: t.books.slug, title: t.books.title, synopsis: t.books.synopsis, priceCents: t.books.priceCents })
    .from(t.books).where(eq(t.books.published, true));
  return json(rows);
}

const book = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,80}$/),
  title: z.string().trim().min(1).max(200),
  synopsis: z.string().max(5000).optional(),
  isbn: z.string().optional().refine((v) => !v || isValidIsbn(v), "ISBN inválido"),
  priceCents: z.number().int().min(0),
  stock: z.number().int().min(0).default(0),
  published: z.boolean().default(false),
});

export async function POST(req: Request) {
  if (!isEditor(req)) return unauthorized();
  const p = book.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Dados inválidos", issues: p.error.flatten().fieldErrors }, 400);
  const [row] = await db().insert(t.books).values(p.data).returning();
  return json(row, 201);
}
