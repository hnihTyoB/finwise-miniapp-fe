import { apiClient, API_BASE_URL } from "@/lib/api-client";
import { safeStorage } from "@/lib/storage";
import { useAuthStore } from "@/stores/auth-store";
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

  getDirectDownloadUrl(jobId: string, downloadUrl?: string | null): string {
    if (downloadUrl && downloadUrl.startsWith("http")) {
      return downloadUrl;
    }
    const token = useAuthStore.getState().accessToken || safeStorage.getItem("accessToken");
    const query = token ? `?proxy=true&token=${encodeURIComponent(token)}` : "?proxy=true";
    return `${API_BASE_URL}/statements/jobs/${jobId}/download${query}`;
  },

  getBackendProxyDownloadUrl(jobId: string): string {
    const token = useAuthStore.getState().accessToken || safeStorage.getItem("accessToken");
    const query = token ? `?proxy=true&token=${encodeURIComponent(token)}` : "?proxy=true";
    return `${API_BASE_URL}/statements/jobs/${jobId}/download${query}`;
  },

  /**
   * Returns a proxy URL with the filename (and extension) in the path.
   * This is needed for Zalo openDocument to detect the file type from the URL extension.
   * Example: /api/v1/statements/jobs/:id/download/finwise-statement-xxxx.pdf?proxy=true&inline=true&token=...
   */
  getDocumentViewerUrl(jobId: string, filename: string): string {
    const token = useAuthStore.getState().accessToken || safeStorage.getItem("accessToken");
    const query = token
      ? `?proxy=true&inline=true&token=${encodeURIComponent(token)}`
      : "?proxy=true&inline=true";
    return `${API_BASE_URL}/statements/jobs/${jobId}/download/${encodeURIComponent(filename)}${query}`;
  },

  /**
   * Returns a proxy URL with filename (and extension) in path, WITHOUT inline=true.
   * This ensures Content-Disposition: attachment for Zalo downloadFile (CSV, XLSX, PDF).
   */
  getProxyDownloadUrl(jobId: string, filename: string): string {
    const token = useAuthStore.getState().accessToken || safeStorage.getItem("accessToken");
    const query = token
      ? `?proxy=true&token=${encodeURIComponent(token)}`
      : "?proxy=true";
    return `${API_BASE_URL}/statements/jobs/${jobId}/download/${encodeURIComponent(filename)}${query}`;
  },

  async downloadStatement(jobId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/statements/jobs/${jobId}/download?proxy=true`,
      {
        responseType: "blob",
      },
    );
    return response.data;
  },
};

