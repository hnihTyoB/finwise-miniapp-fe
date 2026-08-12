import { apiClient } from "@/lib/api-client";
import {
  CategoryInput,
  CategoryResponse,
  CategoryTreeQuery,
  CategoryTreeResponse,
  UpdateCategoryInput,
} from "@/types/category";

function ensureSuccess<T extends { success: boolean; message?: string }>(response: T): T {
  if (!response.success) {
    throw new Error(response.message || "Category request failed");
  }

  return response;
}

export const categoryService = {
  async getTree(query: CategoryTreeQuery): Promise<CategoryTreeResponse> {
    const response = await apiClient.get<CategoryTreeResponse>("/categories/tree", {
      params: query,
    });
    return ensureSuccess(response.data);
  },

  async createCategory(input: CategoryInput): Promise<CategoryResponse> {
    const response = await apiClient.post<CategoryResponse>("/categories", input);
    return ensureSuccess(response.data);
  },

  async updateCategory(id: string, input: UpdateCategoryInput): Promise<CategoryResponse> {
    const response = await apiClient.put<CategoryResponse>(`/categories/${id}`, input);
    return ensureSuccess(response.data);
  },

  async archiveCategory(id: string): Promise<CategoryResponse> {
    const response = await apiClient.delete<CategoryResponse>(`/categories/${id}`);
    return ensureSuccess(response.data);
  },

  async restoreCategory(id: string): Promise<CategoryResponse> {
    const response = await apiClient.patch<CategoryResponse>(`/categories/${id}/restore`);
    return ensureSuccess(response.data);
  },
};
