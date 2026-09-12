export type CurrencyCode =
  | "VND"
  | "USD"
  | "EUR"
  | "JPY"
  | "KRW"
  | "CNY"
  | "GBP"
  | "THB"
  | "SGD"
  | "AUD"
  | "CAD";

export interface CurrencyItem {
  code: CurrencyCode;
  symbol: string;
  nameKey: string;
  decimals: number;
}

export interface ExchangeRateMap {
  [code: string]: number;
}

export interface CurrencyConversionParams {
  amount: number;
  from: CurrencyCode | string;
  to: CurrencyCode | string;
  customRate?: number;
}

export interface CurrencyConversionResult {
  fromAmount: number;
  toAmount: number;
  rate: number;
  from: string;
  to: string;
}
