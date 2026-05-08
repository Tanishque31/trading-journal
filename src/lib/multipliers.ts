export const MULTIPLIERS: Record<string, number> = {
  // 2026 Multipliers (Points to Value conversion)
  NIFTY: 1,
  BANKNIFTY: 1,
  FINNIFTY: 1,
  SENSEX: 1,

  // Energy
  CRUDEOIL: 1,
  NATURALGAS: 1,

  // Metals
  GOLD: 100, // MCX Gold: 1 lot = 100 grams
  SILVER: 30,
};

export interface SymbolOption {
  label: string;
  value: string;
  multiplier: number;
  category: string;
}

export const SUPPORTED_SYMBOLS: SymbolOption[] = [
  { label: "Nifty 50", value: "NIFTY", multiplier: 1, category: "Indices" },
  { label: "Bank Nifty", value: "BANKNIFTY", multiplier: 1, category: "Indices" },
  { label: "Sensex", value: "SENSEX", multiplier: 1, category: "Indices" },
  { label: "Crude Oil", value: "CRUDEOIL", multiplier: 1, category: "Energy" },
  { label: "Natural Gas", value: "NATURALGAS", multiplier: 1, category: "Energy" },
  { label: "Gold (Lot)", value: "GOLD", multiplier: 100, category: "Metals" },
];

export function getMultiplier(symbol: string): number {
  const s = symbol.toUpperCase().replace(/\s+/g, "");
  
  if (MULTIPLIERS[s]) return MULTIPLIERS[s];

  const sortedKeys = Object.keys(MULTIPLIERS).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    if (s.includes(key)) return MULTIPLIERS[key];
  }

  return 1;
}
