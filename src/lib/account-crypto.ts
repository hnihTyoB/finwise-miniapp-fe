import { safeStorage } from "./storage";

const DEVICE_KEY_STORAGE = "finwise.deviceKey";

/**
 * Helper to convert Uint8Array to hex string
 */
function toHex(buffer: Uint8Array): string {
  return Array.from(buffer)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Helper to convert hex string to Uint8Array
 */
function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}

let cachedKey: CryptoKey | null = null;

/**
 * Gets or creates a local device-scoped CryptoKey using Web Crypto API.
 */
async function getDeviceKey(): Promise<CryptoKey | null> {
  if (cachedKey) return cachedKey;
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return null;
  }

  try {
    const rawKeyHex = safeStorage.getItem(DEVICE_KEY_STORAGE);
    let rawKeyBytes: Uint8Array;

    if (!rawKeyHex) {
      rawKeyBytes = new Uint8Array(32); // 256 bits
      window.crypto.getRandomValues(rawKeyBytes);
      safeStorage.setItem(DEVICE_KEY_STORAGE, toHex(rawKeyBytes));
    } else {
      rawKeyBytes = fromHex(rawKeyHex);
    }

    cachedKey = await window.crypto.subtle.importKey(
      "raw",
      rawKeyBytes as unknown as BufferSource,
      { name: "AES-GCM" },
      false,
      ["encrypt", "decrypt"]
    );
    return cachedKey;
  } catch (error) {
    console.warn("[AccountCrypto] Failed to initialize device key:", error);
    return null;
  }
}

/**
 * Encrypts a raw token string using AES-GCM 256-bit.
 */
export async function encryptToken(rawToken: string): Promise<{ encrypted: string; iv: string }> {
  const key = await getDeviceKey();

  // Fallback if Web Crypto is not supported in the current environment
  if (!key || typeof window === "undefined" || !window.crypto?.subtle) {
    const fakeIv = toHex(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
    const encoded = btoa(encodeURIComponent(rawToken));
    return { encrypted: encoded, iv: fakeIv };
  }

  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(iv);

  const encodedData = new TextEncoder().encode(rawToken);
  const ciphertextBuffer = await window.crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encodedData
  );

  return {
    encrypted: toHex(new Uint8Array(ciphertextBuffer)),
    iv: toHex(iv),
  };
}

/**
 * Decrypts an encrypted token string using AES-GCM 256-bit.
 */
export async function decryptToken(encrypted: string, iv: string): Promise<string> {
  const key = await getDeviceKey();

  // Fallback if Web Crypto is not supported
  if (!key || typeof window === "undefined" || !window.crypto?.subtle) {
    try {
      return decodeURIComponent(atob(encrypted));
    } catch {
      return encrypted;
    }
  }

  try {
    const ivBytes = fromHex(iv);
    const ciphertextBytes = fromHex(encrypted);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv: ivBytes as unknown as BufferSource },
      key,
      ciphertextBytes as unknown as BufferSource
    );

    return new TextDecoder().decode(decryptedBuffer);
  } catch (error) {
    console.warn("[AccountCrypto] Decryption failed:", error);
    throw new Error("DECRYPTION_FAILED");
  }
}
