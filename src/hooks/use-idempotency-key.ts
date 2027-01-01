import { useCallback, useRef } from "react";

/**
 * Generates a unique Idempotency-Key (UUID v4) for money-moving requests.
 * Uses crypto.randomUUID when available, with a safe Web Crypto / Math fallback
 * for older WebView runtimes.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
  }

  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Maintains a stable Idempotency-Key for a single form/modal submission session.
 * - Keeps the same key across retries after transient network/5xx errors.
 * - Call `resetKey()` after a successful mutation or when opening a fresh form.
 */
export function useIdempotencyKey() {
  const keyRef = useRef<string | null>(null);

  const getKey = useCallback((): string => {
    if (!keyRef.current) {
      keyRef.current = generateIdempotencyKey();
    }
    return keyRef.current;
  }, []);

  const resetKey = useCallback((): void => {
    keyRef.current = null;
  }, []);

  return { getKey, resetKey };
}
