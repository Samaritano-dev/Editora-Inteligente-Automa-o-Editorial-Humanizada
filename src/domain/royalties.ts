/** Valores monetários sempre em centavos (inteiros). */
export type Sale = { unitPriceCents: number; quantity: number; returned?: number };

export type RoyaltyInput = { sales: Sale[]; ratePercent: number; advanceCents?: number; alreadyPaidCents?: number };
export type RoyaltyResult = { grossCents: number; earnedCents: number; recoupedCents: number; payableCents: number; advanceBalanceCents: number };

export function calcRoyalties(i: RoyaltyInput): RoyaltyResult {
  if (!(i.ratePercent >= 0 && i.ratePercent <= 100)) throw new Error("Percentual de direitos autorais inválido");
  let gross = 0;
  for (const s of i.sales) {
    const net = s.quantity - (s.returned ?? 0);
    if (!Number.isInteger(s.unitPriceCents) || !Number.isInteger(s.quantity) || s.unitPriceCents < 0 || net < 0) {
      throw new Error("Venda inválida");
    }
    gross += s.unitPriceCents * net;
  }
  const earned = Math.round((gross * i.ratePercent) / 100);
  const advance = i.advanceCents ?? 0;
  const recouped = Math.min(earned, advance); // adiantamento é abatido antes de qualquer pagamento
  const payable = Math.max(0, earned - advance - (i.alreadyPaidCents ?? 0));
  return { grossCents: gross, earnedCents: earned, recoupedCents: recouped, payableCents: payable, advanceBalanceCents: advance - recouped };
}
