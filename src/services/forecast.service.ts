import { apiClient } from "@/lib/api-client";
import {
  BudgetDepletionReport,
  ForecastQuery,
  ForecastResponse,
  ForecastRunway,
} from "@/types/forecast";

function ensureSuccess<T>(response: ForecastResponse<T>): ForecastResponse<T> {
  if (response.status === "error" || response.success === false) {
    throw new Error(response.message || "Forecast request failed");
  }
  return response;
}

export const forecastService = {
  async getRunway(query?: ForecastQuery): Promise<ForecastResponse<ForecastRunway>> {
    const response = await apiClient.get<ForecastResponse<ForecastRunway>>("/forecast/runway", {
      params: query,
    });
    return ensureSuccess(response.data);
  },

  async getBudgetDepletion(currency?: string): Promise<ForecastResponse<BudgetDepletionReport>> {
    const response = await apiClient.get<ForecastResponse<BudgetDepletionReport>>(
      "/forecast/budget-depletion",
      {
        params: currency ? { currency } : undefined,
      },
    );
    return ensureSuccess(response.data);
  },
};
