import { useMutation, useQuery } from "@tanstack/react-query";
import { anomalyService } from "@/services/anomaly.service";
import { EvaluateAnomalyInput } from "@/types/anomaly";

export const ANOMALY_QUERY_KEYS = {
  all: ["anomalies"] as const,
  recent: ["anomalies", "recent"] as const,
};

export function useRecentAnomalies() {
  return useQuery({
    queryKey: ANOMALY_QUERY_KEYS.recent,
    queryFn: () => anomalyService.getRecent(),
    staleTime: 30 * 1000,
  });
}

export function useEvaluateAnomaly() {
  return useMutation({
    mutationFn: (input: EvaluateAnomalyInput) => anomalyService.evaluate(input),
  });
}
