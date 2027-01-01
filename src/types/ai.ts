export type AIFocusArea = "ALL" | "SPENDING" | "INCOME" | "CASH_FLOW";
export type AIRecommendationPriority = "BALANCED" | "REDUCE_SPENDING" | "GROW_SAVINGS";
export type TrendDirection = "UP" | "DOWN" | "STABLE";
export type SeverityLevel = "LOW" | "MEDIUM" | "HIGH";
export type PriorityLevel = "LOW" | "MEDIUM" | "HIGH";

export interface AIAnalysisScope {
  dateFrom?: string;
  dateTo?: string;
  currency?: string;
}

export interface AIChatInput extends AIAnalysisScope {
  question: string;
}

export interface AIChatData {
  answer: string;
  highlights: string[];
  caveats: string[];
  suggestedActions: string[];
}

export interface AIInsightTrend {
  title: string;
  direction: TrendDirection;
  description: string;
  evidence: string;
}

export interface AIInsightAnomaly {
  title: string;
  severity: SeverityLevel;
  description: string;
  evidence: string;
}

export interface AIInsightRecommendation {
  title: string;
  priority: PriorityLevel;
  description: string;
}

export interface AIInsightsInput extends AIAnalysisScope {
  focus?: AIFocusArea;
}

export interface AIInsightsData {
  summary: string;
  trends: AIInsightTrend[];
  anomalies: AIInsightAnomaly[];
  recommendations: AIInsightRecommendation[];
}

export interface AIBudgetRecommendation {
  categoryName: string | null;
  currency: string;
  suggestedLimit: string;
  rationale: string;
}

export interface AISavingRecommendation {
  goalName: string | null;
  currency: string;
  suggestedMonthlyContribution: string;
  rationale: string;
}

export interface AIActionRecommendation {
  title: string;
  priority: PriorityLevel;
  description: string;
}

export interface AIRecommendationsInput extends AIAnalysisScope {
  priority?: AIRecommendationPriority;
}

export interface AIRecommendationsData {
  summary: string;
  budgetRecommendations: AIBudgetRecommendation[];
  savingRecommendations: AISavingRecommendation[];
  actions: AIActionRecommendation[];
}

export interface CategorizeTransactionInput {
  description: string;
  amount?: string;
  type?: "INCOME" | "EXPENSE";
  merchant?: string;
  occurredAt?: string;
}

export interface CategorizedCategory {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  icon?: string | null;
  color?: string | null;
}

export interface CategorizeTransactionData {
  category: CategorizedCategory;
  confidence: number;
  reasoning: string;
}

export interface ExtractReceiptInput {
  languageHint?: string;
  currencyHint?: string;
}

export interface ReceiptLineItem {
  name: string;
  quantity: number | null;
  unitPrice: string | null;
  totalAmount: string | null;
}

export interface ExtractReceiptData {
  documentType?: "RECEIPT" | "BANK_TRANSFER";
  transactionType?: "EXPENSE" | "INCOME";
  bankName?: string | null;
  referenceCode?: string | null;
  merchant: string | null;
  transactionDate: string | null;
  totalAmount: string | null;
  currency: string | null;
  taxAmount: string | null;
  category: CategorizedCategory | null;
  lineItems: ReceiptLineItem[];
  rawText: string;
  confidence: number;
  warnings: string[];
}

export interface AIResponseMeta {
  provider: string;
  model: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  context?: {
    from: string;
    to: string;
    currency: string | null;
    transactionCount: number;
    totalTransactionCount: number;
    truncated: boolean;
  };
}

export interface AIServiceResponse<T> {
  success: boolean;
  data: T;
  meta: AIResponseMeta;
}

export interface AIRateLimitError {
  isRateLimit: true;
  message: string;
  code: string;
  retryAfterSeconds: number;
}

export interface AIExchangeRateInput {
  from: string;
  to: string;
  amount?: number;
}

export interface AIExchangeRateData {
  from: string;
  to: string;
  rate: number;
  amount: number;
  convertedAmount: number;
  formattedRate?: string;
  note?: string;
}
