import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;

/** Conexão preguiçosa: o build do Next não precisa de banco. */
export function db() {
  if (!_db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não definida");
    _db = drizzle(postgres(url, { max: 5 }), { schema });
  }
  return _db;
}
export * as t from "./schema";
