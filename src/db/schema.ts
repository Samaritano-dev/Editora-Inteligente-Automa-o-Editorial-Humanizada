import { sql } from "drizzle-orm";
import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { STAGES } from "@/domain/pipeline";

const id = () => uuid("id").primaryKey().default(sql`gen_random_uuid()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const authors = pgTable("authors", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  bio: text("bio"),
  // Link secreto do portal do autor (guardamos só o hash SHA-256).
  portalTokenHash: text("portal_token_hash").unique(),
  createdAt: createdAt(),
});

export const books = pgTable("books", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  synopsis: text("synopsis"),
  isbn: text("isbn").unique(),
  priceCents: integer("price_cents").notNull().default(0),
  stock: integer("stock").notNull().default(0),
  published: boolean("published").notNull().default(false),
  createdAt: createdAt(),
});

export const bookAuthors = pgTable("book_authors", {
  bookId: uuid("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").notNull().references(() => authors.id, { onDelete: "cascade" }),
  royaltyPercent: integer("royalty_percent").notNull().default(10),
});

export const manuscripts = pgTable("manuscripts", {
  id: id(),
  authorId: uuid("author_id").notNull().references(() => authors.id),
  bookId: uuid("book_id").references(() => books.id),
  title: text("title").notNull(),
  genre: text("genre"),
  synopsis: text("synopsis").notNull(),
  excerpt: text("excerpt").notNull(),
  status: text("status", { enum: [...STAGES, "rejected", "withdrawn"] }).notNull().default("received"),
  trackingCode: text("tracking_code").notNull().unique(),
  createdAt: createdAt(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("manuscripts_status_idx").on(t.status)]);

export const manuscriptEvents = pgTable("manuscript_events", {
  id: id(),
  manuscriptId: uuid("manuscript_id").notNull().references(() => manuscripts.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  actor: text("actor").notNull(), // "editor", "agent:<id>" ou "author"
  note: text("note"),
  createdAt: createdAt(),
});

export const reviews = pgTable("reviews", {
  id: id(),
  manuscriptId: uuid("manuscript_id").notNull().references(() => manuscripts.id, { onDelete: "cascade" }),
  reviewer: text("reviewer").notNull(),
  scores: jsonb("scores").$type<Record<string, number>>().notNull(),
  recommendation: text("recommendation", { enum: ["accept", "revise", "reject"] }).notNull(),
  comments: text("comments").notNull(),
  createdAt: createdAt(),
});

export const contracts = pgTable("contracts", {
  id: id(),
  manuscriptId: uuid("manuscript_id").notNull().references(() => manuscripts.id),
  royaltyPercent: integer("royalty_percent").notNull(),
  advanceCents: integer("advance_cents").notNull().default(0),
  fileKey: text("file_key"),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const royaltyStatements = pgTable("royalty_statements", {
  id: id(),
  bookId: uuid("book_id").notNull().references(() => books.id),
  authorId: uuid("author_id").notNull().references(() => authors.id),
  period: text("period").notNull(), // "2026-12"
  grossCents: integer("gross_cents").notNull(),
  earnedCents: integer("earned_cents").notNull(),
  payableCents: integer("payable_cents").notNull(),
  createdAt: createdAt(),
});

export const orders = pgTable("orders", {
  id: id(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  status: text("status", { enum: ["pending", "paid", "shipped", "cancelled"] }).notNull().default("pending"),
  totalCents: integer("total_cents").notNull(),
  createdAt: createdAt(),
});

export const orderItems = pgTable("order_items", {
  id: id(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  bookId: uuid("book_id").notNull().references(() => books.id),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

/** Conteúdo extra do livro acessado por QR Code impresso. */
export const qrExperiences = pgTable("qr_experiences", {
  id: id(),
  slug: text("slug").notNull().unique(),
  bookId: uuid("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: createdAt(),
});

export const agentTasks = pgTable("agent_tasks", {
  id: id(),
  agent: text("agent").notNull(),
  kind: text("kind").notNull(),
  priority: text("priority", { enum: ["urgent", "high", "normal", "low"] }).notNull().default("normal"),
  status: text("status", { enum: ["queued", "running", "done", "blocked"] }).notNull().default("queued"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  result: jsonb("result").$type<Record<string, unknown>>(),
  attempts: integer("attempts").notNull().default(0),
  runAfter: timestamp("run_after", { withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp("started_at", { withTimezone: true }),
  error: text("error"),
  createdAt: createdAt(),
}, (t) => [index("agent_tasks_queue_idx").on(t.status, t.runAfter)]);
