export const AVATAR_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarContentType = (typeof AVATAR_CONTENT_TYPES)[number];

export interface CreatePresignedUploadRequest {
  purpose: "avatar";
  fileName: string;
  contentType: AvatarContentType;
  fileSize: number;
}

export interface PresignedUpload {
  uploadUrl: string;
  publicUrl: string;
  objectKey: string;
  expiresIn: number;
  requiredHeaders: {
    "Content-Type": AvatarContentType;
  };
}
