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
  USD: 25922.52,
  EUR: 30067.05,
  JPY: 168.3,
  KRW: 19.3,
  CNY: 3864.5,
  GBP: 35022.8,
  THB: 784.2,
  SGD: 20448.9,
  AUD: 18591.4,
  CAD: 18710.2,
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

    // 1. Try FloatRates (interbank feed)
    try {
      const response = await fetch("https://www.floatrates.com/daily/usd.json");
      if (response.ok) {
        const data = await response.json();
        if (data && data.vnd?.rate) {
          const usdVnd = parseFloat(String(data.vnd.rate));
          if (!isNaN(usdVnd) && usdVnd > 0) {
            const newVndRates: ExchangeRateMap = { VND: 1, USD: usdVnd };
            for (const [codeLower, info] of Object.entries(data)) {
              const code = codeLower.toUpperCase();
              const item = info as { rate?: string | number; inverseRate?: string | number };
              if (item?.rate) {
                const foreignRateAgainstUsd = parseFloat(String(item.rate));
                if (!isNaN(foreignRateAgainstUsd) && foreignRateAgainstUsd > 0) {
                  newVndRates[code] = Math.round((usdVnd / foreignRateAgainstUsd) * 100) / 100;
                }
              }
            }
            const merged = { ...DEFAULT_VND_RATES, ...newVndRates };
            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
              localStorage.setItem(CACHE_TIME_KEY, String(now));
            } catch {}
            return merged;
          }
        }
      }
    } catch {
      // Continue to open.er-api fallback
    }

    // 2. Try fetching USD-based rates from open exchange API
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
          newVndRates[code] = Math.round((usdVnd / rateNum) * 100) / 100;
        }
      }

      const merged = { ...DEFAULT_VND_RATES, ...newVndRates };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(merged));
        localStorage.setItem(CACHE_TIME_KEY, String(now));
      } catch {}
      return merged;
    }
  } catch {
    // Graceful fallback to default offline rates
  }

  return getCachedRates();
}

/**
 * Fetch real-time live exchange rate for a specific pair from interbank feed (FloatRates / Open Exchange Rates)
 * with robust offline fallback to cached rates. No AI tokens consumed.
 */
export async function fetchLiveExchangeRate(
  from: string,
  to: string
): Promise<{ rate: number; isLive: boolean; note?: string }> {
  const fromCode = from.toUpperCase().trim();
  const toCode = to.toUpperCase().trim();

  if (fromCode === toCode) {
    return { rate: 1, isLive: true, note: "Tỷ giá giữa cùng một loại tiền tệ" };
  }

  // 1. Try FloatRates directly for real-time interbank market rate
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://www.floatrates.com/daily/${fromCode.toLowerCase()}.json`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const target = data[toCode.toLowerCase()];
      if (target?.rate) {
        const rate = parseFloat(String(target.rate));
        if (!isNaN(rate) && rate > 0) {
          return {
            rate,
            isLive: true,
            note: "Tỷ giá thị trường liên ngân hàng (FloatRates)",
          };
        }
      }
    }
  } catch {
    // Ignore network error and continue
  }

  // 2. Try Open Exchange Rates API
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`https://open.er-api.com/v6/latest/${fromCode}`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const targetRate = data.rates?.[toCode];
      if (typeof targetRate === "number" && targetRate > 0) {
        return {
          rate: targetRate,
          isLive: true,
          note: "Tỷ giá thị trường mở (Open Exchange Rates)",
        };
      }
    }
  } catch {
    // Ignore network error
  }

  // 3. Fallback to cached or DEFAULT_VND_RATES
  const cachedRates = getCachedRates();
  const fallbackRate = getExchangeRate(fromCode, toCode, cachedRates);
  return {
    rate: fallbackRate,
    isLive: false,
    note: "Tỷ giá thị trường cơ sở (ngoại tuyến)",
  };
}

