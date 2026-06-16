export interface Launch {
  id: number;
  creator: string;
  token: string;
  name: string;
  totalSupply: bigint;
  sold: bigint;
  xlmRaised: bigint;
  targetXlm: bigint;
  migrated: boolean;
  createdAt: number;
}

export interface BondingCurve {
  virtualXlm: bigint;
  virtualTokens: bigint;
}

export interface TradeParams {
  launchId: number;
  amount: bigint;
  minOut: bigint;
}
