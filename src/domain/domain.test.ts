import { describe, expect, it } from "vitest";
import { canTransition, transition, isTerminal } from "./pipeline";
import { calcRoyalties } from "./royalties";
import { isValidIsbn, isValidIsbn10, isValidIsbn13 } from "./isbn";
import { shiftAt } from "./shifts";
import { onFailure, compareTasks } from "./queue";

describe("pipeline", () => {
  it("segue o fluxo feliz", () => {
    expect(transition("received", "triage")).toBe("triage");
    expect(canTransition("proofing", "editing")).toBe(true);
  });
  it("bloqueia saltos e estados finais", () => {
    expect(() => transition("received", "published")).toThrow();
    expect(canTransition("published", "editing")).toBe(false);
    expect(isTerminal("rejected")).toBe(true);
  });
});

describe("royalties", () => {
  it("calcula sobre vendas líquidas de devoluções", () => {
    const r = calcRoyalties({ sales: [{ unitPriceCents: 5000, quantity: 100, returned: 10 }], ratePercent: 10 });
    expect(r).toMatchObject({ grossCents: 450000, earnedCents: 45000, payableCents: 45000 });
  });
  it("abate adiantamento antes de pagar", () => {
    const r = calcRoyalties({ sales: [{ unitPriceCents: 5000, quantity: 100 }], ratePercent: 10, advanceCents: 80000 });
    expect(r.payableCents).toBe(0);
    expect(r.advanceBalanceCents).toBe(30000);
  });
  it("rejeita entradas inválidas", () => {
    expect(() => calcRoyalties({ sales: [], ratePercent: 101 })).toThrow();
    expect(() => calcRoyalties({ sales: [{ unitPriceCents: 10, quantity: 1, returned: 2 }], ratePercent: 10 })).toThrow();
  });
});

describe("isbn", () => {
  it("valida ISBN-13 e ISBN-10", () => {
    expect(isValidIsbn13("978-0-306-40615-7")).toBe(true);
    expect(isValidIsbn13("978-0-306-40615-8")).toBe(false);
    expect(isValidIsbn10("0-306-40615-2")).toBe(true);
    expect(isValidIsbn("abc")).toBe(false);
  });
});

describe("turnos", () => {
  const tz = "America/Sao_Paulo"; // UTC-3
  it("cobre as 24h, inclusive a virada da meia-noite", () => {
    expect(shiftAt(tz, new Date("2026-12-21T09:00:00Z")).id).toBe("morning"); // 06h
    expect(shiftAt(tz, new Date("2026-12-21T17:00:00Z")).id).toBe("afternoon"); // 14h
    expect(shiftAt(tz, new Date("2026-12-21T03:00:00Z")).id).toBe("night"); // 00h
    expect(shiftAt(tz, new Date("2026-12-21T08:59:00Z")).id).toBe("night"); // 05h59
  });
});

describe("fila", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  it("espera 30 e 60 min e bloqueia na 3ª falha", () => {
    expect(onFailure(1, now).runAfter?.toISOString()).toBe("2026-01-01T00:30:00.000Z");
    expect(onFailure(2, now).runAfter?.toISOString()).toBe("2026-01-01T01:00:00.000Z");
    expect(onFailure(3, now)).toEqual({ status: "blocked", runAfter: null });
  });
  it("ordena por prioridade e depois antiguidade", () => {
    const a = { priority: "normal" as const, createdAt: new Date(1) };
    const b = { priority: "urgent" as const, createdAt: new Date(2) };
    expect([a, b].sort(compareTasks)[0]).toBe(b);
  });
});
