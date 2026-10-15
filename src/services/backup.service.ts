import { apiClient } from "@/lib/api-client";
import {
  BackupImportResult,
  BackupPreviewResponse,
  ExportBackupOptions,
  ImportBackupPayload,
} from "@/types/backup";

export const backupService = {
  /**
   * Xuất file sao lưu JSON (có hoặc không có mật khẩu mã hóa) và kích hoạt tải về thiết bị
   */
  async exportBackup(options?: ExportBackupOptions): Promise<{ data: any; filename: string }> {
    const response = await apiClient.post<{ success: boolean; data: any }>(
      "/backup/export",
      options || {},
    );

    const backupData = response.data.data;
    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const filename = `finwise-backup-${new Date().toISOString().slice(0, 10)}.json`;

    // Kích hoạt download qua thẻ <a> ảo
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    return { data: backupData, filename };
  },

  /**
   * Phân tích và xem trước nội dung file JSON sao lưu (Step 2 Preview)
   */
  async previewBackup(file: File, password?: string): Promise<BackupPreviewResponse> {
    const formData = new FormData();
    formData.append("file", file);
    if (password && password.trim().length > 0) {
      formData.append("password", password.trim());
    }

    const response = await apiClient.post<{ success: boolean; data: BackupPreviewResponse }>(
      "/backup/preview",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return response.data.data;
  },

  /**
   * Thực hiện nạp và hợp nhất dữ liệu nguyên tử (Step 4 Execute)
   */
  async importBackup(file: File, options: ImportBackupPayload): Promise<BackupImportResult> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("options", JSON.stringify(options));
    if (options.password) {
      formData.append("password", options.password);
    }

    const response = await apiClient.post<{ success: boolean; data: BackupImportResult }>(
      "/backup/import",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );

    return response.data.data;
  },
};
