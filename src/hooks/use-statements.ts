import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { statementService } from "@/services/statement.service";
import { CreateStatementExportDto } from "@/types/statement";

export const STATEMENT_QUERY_KEYS = {
  all: ["statements"] as const,
  history: (page = 1, limit = 10) => ["statements", "history", page, limit] as const,
  job: (id: string) => ["statements", "job", id] as const,
  verify: (code: string) => ["statements", "verify", code] as const,
};

export function useStatementHistory(page = 1, limit = 10) {
  return useQuery({
    queryKey: STATEMENT_QUERY_KEYS.history(page, limit),
    queryFn: () => statementService.listHistory(page, limit),
    staleTime: 30 * 1000,
    // Automatically poll every 3s if any job in history is pending or processing
    refetchInterval: (query) => {
      const hasActiveJob = query.state.data?.data?.some(
        (job) => job.status === "PENDING" || job.status === "PROCESSING",
      );
      return hasActiveJob ? 3000 : false;
    },
  });
}

export function useStatementJob(jobId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: STATEMENT_QUERY_KEYS.job(jobId),
    queryFn: () => statementService.getJob(jobId),
    enabled: options?.enabled !== false && Boolean(jobId),
    // Polling every 2.5s if job is still pending or processing
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === "PENDING" || status === "PROCESSING" ? 2500 : false;
    },
  });
}

export function useInitiateStatementExport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateStatementExportDto) => statementService.initiateExport(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STATEMENT_QUERY_KEYS.all });
    },
  });
}

export function useVerifyStatement(code: string) {
  return useQuery({
    queryKey: STATEMENT_QUERY_KEYS.verify(code),
    queryFn: () => statementService.verifyStatement(code),
    enabled: Boolean(code),
    staleTime: 5 * 60 * 1000,
  });
}
