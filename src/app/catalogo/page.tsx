import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Catálogo" };

export default async function Catalogo() {
  const books = await db().select().from(t.books).where(eq(t.books.published, true));
  return (
    <>
      <h1>Catálogo</h1>
      {books.length === 0 && <p className="muted">Nenhum livro publicado ainda.</p>}
      {books.map((b) => (
        <article className="card" key={b.id}>
          <h2><Link href={`/livro/${b.slug}`}>{b.title}</Link></h2>
          <p>{b.synopsis}</p>
          <p className="muted">R$ {(b.priceCents / 100).toFixed(2).replace(".", ",")}</p>
        </article>
      ))}
    </>
  );
}
