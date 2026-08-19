import { apiClient } from "@/lib/api-client";
import { ApiResponse, LoginRequest, User, Session, UpdateProfileRequest } from "@/types/auth";

export const authService = {
  async register(data: any): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/register", data);
    return response.data;
  },

  async verifyEmail(token: string): Promise<ApiResponse> {
    const response = await apiClient.get(`/auth/verify-email?token=${token}`);
    return response.data;
  },

  async login(data: LoginRequest): Promise<ApiResponse<{ user: User; accessToken?: string; refreshToken?: string }>> {
    const response = await apiClient.post("/auth/login", data);
    return response.data;
  },

  async getMe(): Promise<ApiResponse<User>> {
    const response = await apiClient.get("/auth/me");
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

  async updatePassword(data: any): Promise<ApiResponse> {
    const response = await apiClient.put("/auth/password", data);
    return response.data;
  },

  async forgotPassword(data: { email: string }): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/forgot-password", data);
    return response.data;
  },

  async resetPassword(data: any): Promise<ApiResponse> {
    const response = await apiClient.post("/auth/reset-password", data);
    return response.data;
  },

  async getSessions(): Promise<ApiResponse<Session[]>> {
    const response = await apiClient.get("/auth/sessions");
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
};
