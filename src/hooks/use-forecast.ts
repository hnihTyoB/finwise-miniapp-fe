import { useQuery } from "@tanstack/react-query";
import { forecastService } from "@/services/forecast.service";
import { ForecastQuery } from "@/types/forecast";

export const FORECAST_QUERY_KEYS = {
  all: ["forecast"] as const,
  runway: (query?: ForecastQuery) => ["forecast", "runway", query] as const,
  budgetDepletion: ["forecast", "budget-depletion"] as const,
};

export function useForecastRunway(query?: ForecastQuery) {
  return useQuery({
    queryKey: FORECAST_QUERY_KEYS.runway(query),
    queryFn: () => forecastService.getRunway(query),
    staleTime: 60 * 1000,
  });
}

export function useBudgetDepletion() {
  return useQuery({
    queryKey: FORECAST_QUERY_KEYS.budgetDepletion,
    queryFn: () => forecastService.getBudgetDepletion(),
    staleTime: 60 * 1000,
  });
}
