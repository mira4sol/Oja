export type Asset = {
  id: string;
  symbol: string;
  name: string;
  category: string;
  type: 'Nigerian equities' | 'US equities' | 'Fixed income' | 'Real-world assets';
  price: string;
  return: string;
  description: string;
  risk: string;
  accent?: 'sand';
  logoUrl?: string;
  currency?: 'ngn' | 'usd';
  tokenAddress?: string;
  factoryAddress?: string;
};

export type Holding = {
  symbol: string;
  name: string;
  units: string;
  value: string;
  change: string;
  positive: boolean;
  color: string;
};
