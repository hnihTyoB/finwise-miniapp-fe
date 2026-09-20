import { apiClient } from "@/lib/api-client";
import {
  CreateStatementExportDto,
  StatementHistoryResponse,
  StatementJobItem,
  StatementVerifyResponse,
} from "@/types/statement";

export const statementService = {
  async initiateExport(dto: CreateStatementExportDto): Promise<StatementJobItem> {
    const response = await apiClient.post<{ success: boolean; data: StatementJobItem }>(
      "/statements/export",
      dto,
    );
    return response.data.data;
  },

  async getJob(jobId: string): Promise<StatementJobItem> {
    const response = await apiClient.get<{ success: boolean; data: StatementJobItem }>(
      `/statements/jobs/${jobId}`,
    );
    return response.data.data;
  },

  async listHistory(page = 1, limit = 10): Promise<StatementHistoryResponse> {
    const response = await apiClient.get<StatementHistoryResponse>("/statements/history", {
      params: { page, limit },
    });
    return response.data;
  },

  async verifyStatement(code: string): Promise<StatementVerifyResponse> {
    const response = await apiClient.get<{ success: boolean; data: StatementVerifyResponse }>(
      `/statements/verify/${code}`,
    );
    return response.data.data;
  },

  async downloadStatement(jobId: string, downloadUrl?: string | null): Promise<Blob> {
    const targetUrl =
      downloadUrl && downloadUrl.startsWith("http")
        ? downloadUrl
        : `/statements/jobs/${jobId}/download`;

    const response = await apiClient.get<Blob>(targetUrl, {
      responseType: "blob",
    });
    return response.data;
  },
};
