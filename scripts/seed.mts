import { db, t } from "../src/db";

const [book] = await db().insert(t.books).values({
  slug: "livro-de-exemplo", title: "Livro de Exemplo", synopsis: "Um título fictício para testar a loja.",
  priceCents: 4990, stock: 20, published: true,
}).onConflictDoNothing().returning();
if (book) {
  await db().insert(t.qrExperiences).values({ slug: "livro-de-exemplo", bookId: book.id, title: "Bastidores", body: "Conteúdo extra do livro." }).onConflictDoNothing();
}
console.log("Seed concluído.");
process.exit(0);
