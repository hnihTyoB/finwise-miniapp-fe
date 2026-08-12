import axios from "axios";

export class LocalizedError extends Error {}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    // Backend messages are not guaranteed to match the selected UI locale.
    return fallback;
  }

  if (error instanceof LocalizedError && error.message) {
    return error.message;
  }

  return fallback;
}
