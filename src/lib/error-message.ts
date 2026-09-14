import axios from "axios";

export class LocalizedError extends Error {}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: string } | undefined)?.message;
    if (typeof serverMessage === "string" && serverMessage.trim().length > 0) {
      return serverMessage;
    }
    if (error.message && error.message.trim().length > 0) {
      return error.message;
    }
    return fallback;
  }

  if (error instanceof Error && error.message && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}
