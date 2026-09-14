import { apiClient } from "@/lib/api-client";
import {
  BudgetPerformanceReport,
  CashFlowReport,
  FinancialOverview,
  ReportQuery,
  ReportResponse,
  SpendingCategoryReport,
} from "@/types/report";

function ensureSuccess<T>(response: ReportResponse<T>): ReportResponse<T> {
  if (!response.success) {
    throw new Error(response.message || "Report request failed");
  }
  return response;
}

export const reportService = {
  async getOverview(query: ReportQuery): Promise<ReportResponse<FinancialOverview>> {
    const response = await apiClient.get<ReportResponse<FinancialOverview>>("/reports/overview", { params: query });
    return ensureSuccess(response.data);
  },

  async getCashFlow(query: ReportQuery): Promise<ReportResponse<CashFlowReport>> {
    const response = await apiClient.get<ReportResponse<CashFlowReport>>("/reports/cash-flow", { params: query });
    return ensureSuccess(response.data);
  },

  async getSpendingByCategory(query: ReportQuery): Promise<ReportResponse<SpendingCategoryReport>> {
    const response = await apiClient.get<ReportResponse<SpendingCategoryReport>>("/reports/spending-by-category", { params: query });
    return ensureSuccess(response.data);
  },

  async getBudgetPerformance(query: ReportQuery): Promise<ReportResponse<BudgetPerformanceReport>> {
    const response = await apiClient.get<ReportResponse<BudgetPerformanceReport>>("/reports/budget-performance", { params: query });
    return ensureSuccess(response.data);
  },
};
