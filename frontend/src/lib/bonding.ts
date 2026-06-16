/** All values in stroops (1 XLM = 10_000_000 stroops) */

export function calcBuy(virtualXlm: bigint, virtualTokens: bigint, xlmIn: bigint): bigint {
  const k = virtualXlm * virtualTokens;
  const newXlm = virtualXlm + xlmIn;
  return virtualTokens - k / newXlm;
}

export function calcSell(virtualXlm: bigint, virtualTokens: bigint, tokensIn: bigint): bigint {
  const k = virtualXlm * virtualTokens;
  const newTokens = virtualTokens + tokensIn;
  return virtualXlm - k / newTokens;
}

export function currentPrice(virtualXlm: bigint, virtualTokens: bigint): number {
  return Number((virtualXlm * 10_000_000n) / virtualTokens) / 10_000_000;
}

/** Generate curve data points for charting */
export function curvePoints(
  virtualXlm: bigint,
  virtualTokens: bigint,
  totalSupply: bigint,
  points = 50
): { sold: number; price: number }[] {
  const step = totalSupply / BigInt(points);
  return Array.from({ length: points + 1 }, (_, i) => {
    const sold = step * BigInt(i);
    const vt = virtualTokens - sold;
    if (vt <= 0n) return null;
    return { sold: Number(sold) / 1e7, price: currentPrice(virtualXlm, vt) };
  }).filter(Boolean) as { sold: number; price: number }[];
}
