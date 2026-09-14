import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/report.service";
import { ReportQuery } from "@/types/report";

export const reportKeys = {
  all: ["reports"] as const,
  overview: (query: ReportQuery) => [...reportKeys.all, "overview", query] as const,
  cashFlow: (query: ReportQuery) => [...reportKeys.all, "cash-flow", query] as const,
  spending: (query: ReportQuery) => [...reportKeys.all, "spending-by-category", query] as const,
  budgets: (query: ReportQuery) => [...reportKeys.all, "budget-performance", query] as const,
};

const queryDefaults = {
  staleTime: 5 * 60_000,
  refetchOnMount: "always" as const,
  refetchOnWindowFocus: true,
} as const;

export function useReportOverview(query: ReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.overview(query),
    queryFn: () => reportService.getOverview(query),
    enabled,
    ...queryDefaults,
  });
}

export function useCashFlowReport(query: ReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.cashFlow(query),
    queryFn: () => reportService.getCashFlow(query),
    enabled,
    ...queryDefaults,
  });
}

export function useSpendingReport(query: ReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.spending(query),
    queryFn: () => reportService.getSpendingByCategory(query),
    enabled,
    ...queryDefaults,
  });
}

export function useBudgetPerformanceReport(query: ReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.budgets(query),
    queryFn: () => reportService.getBudgetPerformance(query),
    enabled,
    ...queryDefaults,
  });
}
