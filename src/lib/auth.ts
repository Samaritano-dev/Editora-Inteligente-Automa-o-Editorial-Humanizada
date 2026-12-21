import { createHash, timingSafeEqual } from "node:crypto";

const sha = (s: string) => createHash("sha256").update(s).digest();

/** Comparação em tempo constante; falha fechada se o segredo não estiver definido. */
export function safeEqual(a: string, b: string | undefined): boolean {
  if (!b) return false;
  return timingSafeEqual(sha(a), sha(b));
}

export const hashToken = (token: string) => sha(token).toString("hex");

export function bearer(req: Request): string {
  const h = req.headers.get("authorization") ?? "";
  return h.startsWith("Bearer ") ? h.slice(7) : "";
}

export const isEditor = (req: Request) => safeEqual(bearer(req), process.env.EDITORA_ADMIN_TOKEN);
export const isCron = (req: Request) => safeEqual(bearer(req), process.env.CRON_SECRET);

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const unauthorized = () => json({ error: "Não autorizado" }, 401);
