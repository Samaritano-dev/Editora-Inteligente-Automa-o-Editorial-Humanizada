import Anthropic from "@anthropic-ai/sdk";

export interface AiProvider {
  complete(system: string, user: string): Promise<string>;
}

class AnthropicProvider implements AiProvider {
  private client = new Anthropic();
  async complete(system: string, user: string) {
    const res = await this.client.messages.create({
      model: process.env.AI_MODEL ?? "claude-sonnet-5-5",
      max_tokens: 1500,
      system,
      messages: [{ role: "user", content: user }],
    });
    return res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  }
}

/** Sem custo e determinístico: serve para desenvolvimento e testes. */
export class MockProvider implements AiProvider {
  async complete(_system: string, user: string) {
    return JSON.stringify({ summary: user.slice(0, 120), score: 3, recommendation: "revise", notes: "Resposta simulada (AI_PROVIDER=mock)." });
  }
}

export function getProvider(): AiProvider {
  if ((process.env.AI_PROVIDER ?? "mock") === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY ausente com AI_PROVIDER=anthropic");
    return new AnthropicProvider();
  }
  return new MockProvider();
}
