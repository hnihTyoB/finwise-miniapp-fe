import { Wallet } from "@/types/wallet";

export const WALLET_COLORS = ["#8B7CF6", "#60A5FA", "#34D399", "#FBBF24", "#FB7185"] as const;

export const WALLET_ICONS = [
  { value: "wallet", labelKey: "wallet.icons.wallet" },
  { value: "cash", labelKey: "wallet.icons.cash" },
  { value: "bank", labelKey: "wallet.icons.bank" },
  { value: "card", labelKey: "wallet.icons.card" },
  { value: "savings", labelKey: "wallet.icons.savings" },
] as const;

export function formatWalletBalance(balance: string, currency: string, locale: string): string {
  const numericBalance = Number(balance);
  if (!Number.isFinite(numericBalance)) {
    return `${balance} ${currency}`;
  }

  const isVnd = currency === "VND";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: isVnd ? 0 : 2,
    }).format(numericBalance);
  } catch {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: isVnd ? 0 : 2 }).format(numericBalance)} ${currency}`;
  }
}

export function groupBalancesByCurrency(wallets: Wallet[]): Array<{ currency: string; balance: string }> {
  const balances = new Map<string, number>();
  wallets
    .filter((wallet) => !wallet.isArchived)
    .forEach((wallet) => {
      balances.set(wallet.currency, (balances.get(wallet.currency) || 0) + Number(wallet.balance));
    });

  return Array.from(balances.entries()).map(([currency, balance]) => ({
    currency,
    balance: currency === "VND" ? Math.round(balance).toString() : balance.toFixed(2),
  }));
}
