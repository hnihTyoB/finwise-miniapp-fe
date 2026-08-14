import { PaginationMeta } from "./wallet";

export type SavingGoalStatus = "ACTIVE" | "PAUSED" | "COMPLETED";

export type SavingGoalSortField =
  | "name"
  | "targetAmount"
  | "targetDate"
  | "createdAt"
  | "updatedAt";

export type SavingContributionSortField =
  | "amount"
  | "contributedAt"
  | "createdAt"
  | "updatedAt";

export type SavingGoalSortOrder = "asc" | "desc";

export interface SavingGoalProgress {
  savedAmount: string;
  remainingAmount: string;
  progressPercentage: string;
  contributionCount: number;
  lastContributionAt: string | null;
  daysRemaining: number;
  isOverdue: boolean;
}

export interface SavingGoal {
  id: string;
  name: string;
  targetAmount: string;
  currency: string;
  targetDate: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  status: SavingGoalStatus;
  completedAt: string | null;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  progress: SavingGoalProgress;
}

export interface SavingGoalQuery {
  search?: string;
  status?: SavingGoalStatus;
  dueFrom?: string;
  dueTo?: string;
  includeArchived: boolean;
  sortBy: SavingGoalSortField;
  order: SavingGoalSortOrder;
  page: number;
  limit: number;
}

export interface CreateSavingGoalInput {
  name: string;
  targetAmount: string;
  currency: string;
  targetDate: string;
  description?: string | null;
  icon?: string | null;
  color?: string | null;
}

export interface UpdateSavingGoalInput extends Partial<CreateSavingGoalInput> {
  status?: Extract<SavingGoalStatus, "ACTIVE" | "PAUSED">;
}

export interface SavingContribution {
  id: string;
  savingGoalId: string;
  amount: string;
  contributedAt: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SavingContributionQuery {
  dateFrom?: string;
  dateTo?: string;
  sortBy: SavingContributionSortField;
  order: SavingGoalSortOrder;
  page: number;
  limit: number;
}

export interface SavingContributionInput {
  amount: string;
  contributedAt: string;
  note?: string | null;
}

export type UpdateSavingContributionInput = Partial<SavingContributionInput>;

export interface SavingGoalListResponse {
  success: boolean;
  message?: string;
  data: SavingGoal[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface SavingGoalResponse {
  success: boolean;
  message?: string;
  data: SavingGoal;
  errors?: unknown[] | null;
}

export interface SavingContributionListResponse {
  success: boolean;
  message?: string;
  data: SavingContribution[];
  meta: PaginationMeta;
  errors?: unknown[] | null;
}

export interface SavingContributionMutationData {
  contribution: SavingContribution;
  goal: SavingGoal;
}

export interface SavingContributionMutationResponse {
  success: boolean;
  message?: string;
  data: SavingContributionMutationData;
  errors?: unknown[] | null;
}

export interface DeleteSavingContributionResponse {
  success: boolean;
  message?: string;
  data: { id: string; goal: SavingGoal };
  errors?: unknown[] | null;
}
