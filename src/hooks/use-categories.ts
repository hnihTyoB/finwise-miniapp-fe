import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { categoryService } from "@/services/category.service";
import { CategoryInput, CategoryTreeQuery, UpdateCategoryInput } from "@/types/category";

export const categoryKeys = {
  all: ["categories"] as const,
  trees: () => [...categoryKeys.all, "tree"] as const,
  tree: (query: CategoryTreeQuery) => [...categoryKeys.trees(), query] as const,
};

export function useCategoryTree(query: CategoryTreeQuery) {
  return useQuery({
    queryKey: categoryKeys.tree(query),
    queryFn: () => categoryService.getTree(query),
    staleTime: 60_000,
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CategoryInput) => categoryService.createCategory(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateCategoryInput }) => (
      categoryService.updateCategory(id, input)
    ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}

function useCategoryAction(action: (id: string) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
}

export function useArchiveCategory() {
  return useCategoryAction(categoryService.archiveCategory);
}

export function useRestoreCategory() {
  return useCategoryAction(categoryService.restoreCategory);
}
