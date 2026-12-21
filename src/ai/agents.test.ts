import { describe, expect, it } from "vitest";
import { MockProvider } from "./provider";
import { parseOpinion, runAgent } from "./agents";

describe("agentes", () => {
  it("aceita JSON em bloco de código", () => {
    expect(parseOpinion('```json\n{"summary":"ok","score":4,"recommendation":"accept","notes":""}\n```').score).toBe(4);
  });
  it("rejeita resposta fora do formato", () => {
    expect(() => parseOpinion("sem json")).toThrow();
    expect(() => parseOpinion('{"summary":"x","score":9,"recommendation":"accept","notes":""}')).toThrow();
  });
  it("roda com o provider simulado", async () => {
    const r = await runAgent("triage", { title: "T", synopsis: "S", excerpt: "E" }, new MockProvider());
    expect(r.recommendation).toBe("revise");
  });
});
