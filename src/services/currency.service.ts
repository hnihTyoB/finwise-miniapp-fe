import {
  CurrencyCode,
  CurrencyConversionParams,
  CurrencyConversionResult,
  CurrencyItem,
  ExchangeRateMap,
} from "@/types/currency";

export const POPULAR_CURRENCIES: CurrencyItem[] = [
  { code: "VND", symbol: "₫", nameKey: "currency.vnd", decimals: 0 },
  { code: "USD", symbol: "$", nameKey: "currency.usd", decimals: 2 },
  { code: "EUR", symbol: "€", nameKey: "currency.eur", decimals: 2 },
  { code: "JPY", symbol: "¥", nameKey: "currency.jpy", decimals: 0 },
  { code: "KRW", symbol: "₩", nameKey: "currency.krw", decimals: 0 },
  { code: "CNY", symbol: "¥", nameKey: "currency.cny", decimals: 2 },
  { code: "GBP", symbol: "£", nameKey: "currency.gbp", decimals: 2 },
  { code: "THB", symbol: "฿", nameKey: "currency.thb", decimals: 2 },
  { code: "SGD", symbol: "S$", nameKey: "currency.sgd", decimals: 2 },
  { code: "AUD", symbol: "A$", nameKey: "currency.aud", decimals: 2 },
  { code: "CAD", symbol: "C$", nameKey: "currency.cad", decimals: 2 },
];

/**
 * Standard default exchange rates relative to VND (1 foreign unit = X VND).
 * Regularly updated as baseline fallback for offline / quick calculations.
 */
export const DEFAULT_VND_RATES: ExchangeRateMap = {
  VND: 1,
  USD: 25450,
  EUR: 27600,
  JPY: 165,
  KRW: 19,
  CNY: 3550,
  GBP: 32800,
  THB: 740,
  SGD: 19400,
  AUD: 16800,
  CAD: 18500,
};

const CACHE_KEY = "finwise.currency_rates";
const CACHE_TIME_KEY = "finwise.currency_rates_timestamp";
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

/**
 * Calculate the exchange rate from one currency to another (1 unit of from = X units of to).
 */
export function getExchangeRate(
  from: string,
  to: string,
  rates: ExchangeRateMap = DEFAULT_VND_RATES,
  customRate?: number
): number {
  if (customRate && customRate > 0) {
    return customRate;
  }

  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();

  if (fromCode === toCode) {
    return 1;
  }

  const fromRateInVnd = rates[fromCode] ?? DEFAULT_VND_RATES[fromCode] ?? 1;
  const toRateInVnd = rates[toCode] ?? DEFAULT_VND_RATES[toCode] ?? 1;

  if (toRateInVnd === 0) return 1;

  return fromRateInVnd / toRateInVnd;
}

/**
 * Convert an amount between two currencies.
 */
export function convertCurrency({
  amount,
  from,
  to,
  customRate,
}: CurrencyConversionParams): CurrencyConversionResult {
  const rate = getExchangeRate(from, to, getCachedRates(), customRate);
  const rawConverted = Math.max(0, amount * rate);

  const targetItem = POPULAR_CURRENCIES.find((c) => c.code === to.toUpperCase());
  const decimals = targetItem ? targetItem.decimals : to.toUpperCase() === "VND" ? 0 : 2;

  const toAmount =
    decimals === 0
      ? Math.round(rawConverted)
      : Math.round(rawConverted * Math.pow(10, decimals)) / Math.pow(10, decimals);

  return {
    fromAmount: amount,
    toAmount,
    rate,
    from: from.toUpperCase(),
    to: to.toUpperCase(),
  };
}

/**
 * Get cached rates or fallback to default rates.
 */
export function getCachedRates(): ExchangeRateMap {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (typeof parsed === "object" && parsed !== null) {
        return { ...DEFAULT_VND_RATES, ...parsed };
      }
    }
  } catch {
    // Ignore localStorage parse errors
  }
  return DEFAULT_VND_RATES;
}

/**
 * Fetch latest exchange rates from open exchange API with cache and fallback.
 */
export async function fetchLatestRates(): Promise<ExchangeRateMap> {
  try {
    const lastTimestamp = Number(localStorage.getItem(CACHE_TIME_KEY) || 0);
    const now = Date.now();

    if (now - lastTimestamp < CACHE_TTL_MS) {
      const cached = getCachedRates();
      if (cached && Object.keys(cached).length > 1) {
        return cached;
      }
    }

    // Try fetching USD-based rates from free open API
    const response = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!response.ok) {
      return getCachedRates();
    }

    const data = await response.json();
    const usdRates = data?.rates;

    if (usdRates && typeof usdRates === "object" && usdRates.VND) {
      const usdVnd = Number(usdRates.VND) || DEFAULT_VND_RATES.USD;
      const newVndRates: ExchangeRateMap = { VND: 1 };

      for (const [code, rateAgainstUsd] of Object.entries(usdRates)) {
        const rateNum = Number(rateAgainstUsd);
        if (rateNum > 0) {
          // 1 USD = rateNum [CODE] => 1 [CODE] = (usdVnd / rateNum) VND
          newVndRates[code] = Math.round((usdVnd / rateNum) * 100) / 100;
        }
      }

      const merged = { ...DEFAULT_VND_RATES, ...newVndRates };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
        localStorage.setItem(CACHE_TIME_KEY, String(now));
      } catch {
        // Storage might be full
      }
      return merged;
    }
  } catch {
    // Graceful fallback to default offline rates
  }

  return getCachedRates();
}
