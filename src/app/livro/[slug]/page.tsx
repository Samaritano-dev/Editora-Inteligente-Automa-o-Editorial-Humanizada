import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, t } from "@/db";

export const dynamic = "force-dynamic";

export default async function Livro({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [b] = await db().select().from(t.books).where(and(eq(t.books.slug, slug), eq(t.books.published, true)));
  if (!b) notFound();
  return (
    <article>
      <h1>{b.title}</h1>
      <p>{b.synopsis}</p>
      <p>R$ {(b.priceCents / 100).toFixed(2).replace(".", ",")} · {b.stock > 0 ? "Em estoque" : "Esgotado"}</p>
      {b.isbn && <p className="muted">ISBN {b.isbn}</p>}
    </article>
  );
}
