import { apiClient } from "@/lib/api-client";
import {
  AnomalyEvaluationResult,
  AnomalyResponse,
  EvaluateAnomalyInput,
  FlaggedAnomalyTransaction,
} from "@/types/anomaly";

function ensureSuccess<T>(response: AnomalyResponse<T>): AnomalyResponse<T> {
  if (response.success === false) {
    throw new Error(response.message || "Anomaly request failed");
  }
  return response;
}

export const anomalyService = {
  async evaluate(input: EvaluateAnomalyInput): Promise<AnomalyResponse<AnomalyEvaluationResult>> {
    const response = await apiClient.post<AnomalyResponse<AnomalyEvaluationResult>>(
      "/anomalies/evaluate",
      input,
    );
    return ensureSuccess(response.data);
  },

  async getRecent(): Promise<AnomalyResponse<FlaggedAnomalyTransaction[]>> {
    const response = await apiClient.get<AnomalyResponse<FlaggedAnomalyTransaction[]>>(
      "/anomalies/recent",
    );
    return ensureSuccess(response.data);
  },
};
