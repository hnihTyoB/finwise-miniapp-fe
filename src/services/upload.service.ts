import { apiClient } from "@/lib/api-client";
import { ApiResponse } from "@/types/auth";
import {
  AVATAR_CONTENT_TYPES,
  AvatarContentType,
  CreatePresignedUploadRequest,
  PresignedUpload,
} from "@/types/upload";

const isAvatarContentType = (value: string): value is AvatarContentType =>
  AVATAR_CONTENT_TYPES.some((contentType) => contentType === value);

export const uploadService = {
  async createPresignedUpload(
    data: CreatePresignedUploadRequest
  ): Promise<ApiResponse<PresignedUpload>> {
    const response = await apiClient.post("/uploads/presign", data);
    return response.data;
  },

  async uploadAvatar(file: File): Promise<PresignedUpload> {
    if (!isAvatarContentType(file.type)) {
      throw new Error("Ảnh đại diện phải là JPEG, PNG hoặc WebP.");
    }

    const presignResponse = await this.createPresignedUpload({
      purpose: "avatar",
      fileName: file.name,
      contentType: file.type,
      fileSize: file.size,
    });
    if (!presignResponse.success || !presignResponse.data) {
      throw new Error("Không thể tạo đường dẫn tải ảnh lên.");
    }

    const upload = presignResponse.data;
    try {
      const response = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: upload.requiredHeaders,
        body: file,
      });
      if (!response.ok) {
        throw new Error(`Tải ảnh lên dịch vụ lưu trữ thất bại (HTTP ${response.status}: ${response.statusText || "Lỗi lưu trữ"}).`);
      }
    } catch (err: unknown) {
      if (err instanceof Error) throw err;
      throw new Error(`Lỗi kết nối khi tải ảnh lên: ${String(err)}`);
    }

    return upload;
  },
};
