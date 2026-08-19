export type QueryTimeRangeType =
  | 'TODAY'
  | 'THIS_WEEK'
  | 'LAST_WEEK'
  | 'THIS_MONTH'
  | 'LAST_MONTH'
  | 'THIS_YEAR'
  | 'LAST_7_DAYS'
  | 'LAST_30_DAYS'
  | 'CUSTOM';

export type QueryAggregationType = 'SUM' | 'COUNT' | 'AVERAGE' | 'MIN' | 'MAX' | 'LIST';

export type QueryGroupByType = 'CATEGORY' | 'WALLET' | 'DAY' | 'MONTH' | 'NONE';

export interface QueryAST {
  rawQuery: string;
  timeRange: {
    type: QueryTimeRangeType;
    dateFrom?: string;
    dateTo?: string;
  };
  transactionType: 'INCOME' | 'EXPENSE' | 'TRANSFER' | 'ALL';
  categoryIds?: string[];
  categoryNames?: string[];
  walletIds?: string[];
  walletNames?: string[];
  amountFilter?: {
    minAmount?: number;
    maxAmount?: number;
  };
  aggregation: QueryAggregationType;
  groupBy: QueryGroupByType;
  limit?: number;
}

export interface ParseQueryResponse {
  ast: QueryAST;
  interpretedDescription: string;
}

export interface QueryGroupResult {
  key: string;
  label: string;
  total: string;
  count: number;
}

export interface QueryTransactionItem {
  id: string;
  date: string;
  amount: string;
  type: string;
  description: string | null;
  categoryName: string;
  walletName: string;
}

export interface ExecuteQueryResult {
  summary: string;
  timeRangeDescription: string;
  aggregation: QueryAggregationType;
  totalValue: string;
  count: number;
  average: string;
  minValue: string | null;
  maxValue: string | null;
  currency: string;
  groups?: QueryGroupResult[];
  items?: QueryTransactionItem[];
}

export interface QueryResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
