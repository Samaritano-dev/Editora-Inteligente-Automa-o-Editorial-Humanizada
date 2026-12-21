import { isCron, json, unauthorized } from "@/lib/auth";
import { tick } from "@/lib/worker";

// Chamado pelo agendador (cron do host, GitHub Actions, etc.) a cada poucos minutos.
export async function POST(req: Request) {
  if (!isCron(req)) return unauthorized();
  return json(await tick());
}
