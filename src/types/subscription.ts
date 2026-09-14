export type SubscriptionFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface DiscoveredSubscription {
  merchantName: string;
  categoryName: string;
  categoryId: string;
  currency: string;
  averageAmount: string;
  latestAmount: string;
  frequency: SubscriptionFrequency;
  occurrenceCount: number;
  firstObservedAt: string;
  lastObservedAt: string;
  nextExpectedAt: string;
  confidenceScore: number;
  isPriceDrift: boolean;
  priceDriftPercentage: number | null;
  isLinkedToReminder: boolean;
  isLinkedToSchedule?: boolean;
}

export interface ConvertSubscriptionInput {
  merchantName: string;
  amount: string;
  currency?: string;
  frequency: SubscriptionFrequency;
  remindAt: string;
  remindDaysBefore?: number;
  categoryId?: string;
}

export interface DiscoveryReport {
  totalDiscovered: number;
  items: DiscoveredSubscription[];
}

export interface SubscriptionResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
