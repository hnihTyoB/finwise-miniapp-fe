import { apiClient } from "@/lib/api-client";
import {
  ApiResponse,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  Session,
  SessionQuery,
  SessionsResponse,
  UpdateAvatarRequest,
  UpdatePasswordRequest,
  UpdateProfileRequest,
  User,
} from "@/types/auth";

export const authService = {
  async register(data: RegisterRequest): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/register", data);
    return response.data;
  },

  async verifyEmail(token: string): Promise<ApiResponse> {
    const response = await apiClient.get(`/auth/verify-email?token=${token}`);
    return response.data;
  },

  async login(data: LoginRequest): Promise<ApiResponse<{ user: User; accessToken?: string; refreshToken?: string }>> {
    const response = await apiClient.post("/auth/login", data, { timeout: 45000 });
    return response.data;
  },

  async getMe(): Promise<ApiResponse<User>> {
    const response = await apiClient.get("/auth/me");
    return response.data;
  },

  async refresh(data?: { refreshToken?: string }): Promise<ApiResponse<{ user?: User; accessToken: string; refreshToken?: string }>> {
    const response = await apiClient.post("/auth/refresh", data || {});
    return response.data;
  },

  async switchAccount(data: { refreshToken: string }): Promise<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>> {
    const response = await apiClient.post("/auth/switch", data);
    return response.data;
  },

  async logout(): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/logout", {});
    return response.data;
  },

  async updateProfile(data: UpdateProfileRequest): Promise<ApiResponse<User>> {
    const response = await apiClient.put("/auth/profile", data);
    return response.data;
  },

  async updateAvatar(data: UpdateAvatarRequest): Promise<ApiResponse<User>> {
    const response = await apiClient.put("/auth/avatar", data);
    return response.data;
  },

  async deleteAvatar(): Promise<ApiResponse<User>> {
    const response = await apiClient.delete("/auth/avatar");
    return response.data;
  },

  async updatePassword(data: UpdatePasswordRequest): Promise<ApiResponse> {
    const response = await apiClient.put("/auth/password", data);
    return response.data;
  },

  async forgotPassword(data: { email: string }): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/forgot-password", data);
    return response.data;
  },

  async resetPassword(data: ResetPasswordRequest): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/reset-password", data);
    return response.data;
  },

  async getSessions(params?: SessionQuery): Promise<SessionsResponse> {
    const response = await apiClient.get("/auth/sessions", { params });
    return response.data;
  },

  async revokeSession(id: string): Promise<ApiResponse> {
    const response = await apiClient.delete(`/auth/sessions/${id}`);
    return response.data;
  },

  async revokeOtherSessions(): Promise<ApiResponse> {
    const response = await apiClient.delete("/auth/sessions");
    return response.data;
  },

  async loginWithZalo(data: {
    accessToken: string;
    phoneToken?: string;
    phoneNumber?: string;
    zaloId?: string;
    name?: string;
    avatar?: string;
  }): Promise<ApiResponse<{ user: User; accessToken?: string; refreshToken?: string }>> {
    const response = await apiClient.post("/auth/zalo-login", data);
    return response.data;
  },

  async linkZaloAccount(data: {
    accessToken: string;
    zaloId?: string;
    name?: string;
    avatar?: string;
  }): Promise<ApiResponse<User>> {
    const response = await apiClient.post("/auth/zalo-link", data);
    return response.data;
  },

  async unlinkZaloAccount(): Promise<ApiResponse<User>> {
    const response = await apiClient.delete("/auth/zalo-link");
    return response.data;
  },
};
