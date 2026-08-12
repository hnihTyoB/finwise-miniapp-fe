export type TransactionType = "INCOME" | "EXPENSE";

export type CategorySource = "ALL" | "SYSTEM" | "USER";

export type CategorySortField = "name" | "createdAt" | "updatedAt";

export type CategorySortOrder = "asc" | "desc";

export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  type: TransactionType;
  icon: string | null;
  color: string | null;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTreeNode extends Category {
  children: CategoryTreeNode[];
}

export interface CategoryTreeQuery {
  search?: string;
  type?: TransactionType;
  source: CategorySource;
  includeArchived: boolean;
}

export interface CategoryInput {
  name: string;
  type: TransactionType;
  parentId?: string | null;
  icon?: string | null;
  color?: string | null;
}

export type UpdateCategoryInput = Partial<CategoryInput>;

export interface CategoryTreeResponse {
  success: boolean;
  message?: string;
  data: CategoryTreeNode[];
  errors?: unknown[] | null;
}

export interface CategoryResponse {
  success: boolean;
  message?: string;
  data: Category;
  errors?: unknown[] | null;
}
