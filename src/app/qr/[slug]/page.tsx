import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";

export const dynamic = "force-dynamic";

export default async function Qr({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [q] = await db().select().from(t.qrExperiences).where(eq(t.qrExperiences.slug, slug));
  if (!q) notFound();
  return (<article><h1>{q.title}</h1><p style={{ whiteSpace: "pre-wrap" }}>{q.body}</p></article>);
}
