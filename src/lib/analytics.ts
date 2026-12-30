/**
 * FinWise Analytics & Conversion Tracking Module
 * Conforms to Google Tag Manager, GA4, and Zalo Mini App runtime standards.
 * Follows core principles:
 * 1. Fire on confirmed backend success, never on attempt.
 * 2. Anonymize sensitive financial amounts into discrete value brackets.
 * 3. Never collect PII (Personally Identifiable Information).
 */

export type AnalyticsEventName =
  | "app_opened"
  | "login_completed"
  | "wallet_created"
  | "first_transaction_logged"
  | "transaction_created"
  | "receipt_scan_started"
  | "receipt_scan_completed"
  | "budget_created"
  | "nl_query_executed"
  | "app_shared";

export interface AnalyticsPayload {
  [key: string]: string | number | boolean | null | undefined;
}

/**
 * Sanitizes numeric financial amounts into privacy-friendly brackets.
 * Prevents leaking private financial balances while still enabling conversion value analysis.
 */
export function formatAmountBracket(amount: number): string {
  if (isNaN(amount) || amount <= 0) return "zero_or_invalid";
  if (amount < 100_000) return "tier_under_100k";
  if (amount < 500_000) return "tier_100k_500k";
  if (amount < 2_000_000) return "tier_500k_2m";
  return "tier_above_2m";
}

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
  }
}

export const analytics = {
  /**
   * Dispatches an event to all available telemetry sinks (dataLayer, gtag, console).
   */
  track(eventName: AnalyticsEventName, properties: AnalyticsPayload = {}): void {
    try {
      const enrichedPayload: AnalyticsPayload = {
        ...properties,
        timestamp: new Date().toISOString(),
        client_platform: typeof window !== "undefined" && window.location.protocol === "zbrowser:" ? "zalo_miniapp" : "web",
      };

      // 1. Google Tag Manager / GTM DataLayer
      if (typeof window !== "undefined") {
        if (!Array.isArray(window.dataLayer)) {
          window.dataLayer = [];
        }
        window.dataLayer.push({
          event: eventName,
          ...enrichedPayload,
        });
      }

      // 2. Google Analytics 4 gtag.js
      if (typeof window !== "undefined" && typeof window.gtag === "function") {
        window.gtag("event", eventName, enrichedPayload);
      }

      // 3. Development / Diagnostic logger
      if (import.meta.env.DEV) {
        console.debug(`[Analytics Track] 🎯 ${eventName}`, enrichedPayload);
      }
    } catch (err) {
      // Fail-safe: telemetry errors must never interrupt user experience
      if (import.meta.env.DEV) {
        console.warn("[Analytics Warning] Failed to dispatch event:", eventName, err);
      }
    }
  },

  /**
   * Tracks user activation: The First Transaction Logged (Primary North Star Conversion).
   */
  trackFirstTransaction(properties: AnalyticsPayload = {}): void {
    this.track("first_transaction_logged", properties);
  },

  /**
   * Tracks regular transaction creation upon confirmed API response (200 OK).
   */
  trackTransactionCreated(properties: AnalyticsPayload = {}): void {
    this.track("transaction_created", properties);
  },

  /**
   * Tracks budget goal setting upon confirmed API response.
   */
  trackBudgetCreated(properties: AnalyticsPayload = {}): void {
    this.track("budget_created", properties);
  },

  /**
   * Tracks AI OCR receipt scanning milestones.
   */
  trackReceiptScan(stage: "started" | "completed", properties: AnalyticsPayload = {}): void {
    this.track(stage === "started" ? "receipt_scan_started" : "receipt_scan_completed", properties);
  },
};

