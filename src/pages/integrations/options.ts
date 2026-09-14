import { PERMISSIONS, PermissionName } from "@/common/constants";

export interface IntegrationOption<T extends string = string> {
  value: T;
  labelKey: string;
}

export const API_KEY_SCOPE_OPTIONS: ReadonlyArray<IntegrationOption<PermissionName>> = [
  { value: PERMISSIONS.WALLET_READ, labelKey: "integrations.apiKeys.scopes.walletRead" },
  { value: PERMISSIONS.WALLET_CREATE, labelKey: "integrations.apiKeys.scopes.walletCreate" },
  { value: PERMISSIONS.WALLET_UPDATE, labelKey: "integrations.apiKeys.scopes.walletUpdate" },
  { value: PERMISSIONS.WALLET_DELETE, labelKey: "integrations.apiKeys.scopes.walletDelete" },
  { value: PERMISSIONS.CATEGORY_READ, labelKey: "integrations.apiKeys.scopes.categoryRead" },
  { value: PERMISSIONS.CATEGORY_CREATE, labelKey: "integrations.apiKeys.scopes.categoryCreate" },
  { value: PERMISSIONS.CATEGORY_UPDATE, labelKey: "integrations.apiKeys.scopes.categoryUpdate" },
  { value: PERMISSIONS.CATEGORY_DELETE, labelKey: "integrations.apiKeys.scopes.categoryDelete" },
  { value: PERMISSIONS.TRANSACTION_READ, labelKey: "integrations.apiKeys.scopes.transactionRead" },
  { value: PERMISSIONS.TRANSACTION_CREATE, labelKey: "integrations.apiKeys.scopes.transactionCreate" },
  { value: PERMISSIONS.TRANSACTION_UPDATE, labelKey: "integrations.apiKeys.scopes.transactionUpdate" },
  { value: PERMISSIONS.TRANSACTION_DELETE, labelKey: "integrations.apiKeys.scopes.transactionDelete" },
  { value: PERMISSIONS.REPORT_READ, labelKey: "integrations.apiKeys.scopes.reportRead" },
  { value: PERMISSIONS.JOB_READ, labelKey: "integrations.apiKeys.scopes.jobRead" },
  { value: PERMISSIONS.JOB_CREATE, labelKey: "integrations.apiKeys.scopes.jobCreate" },
];

export const WEBHOOK_EVENT_OPTIONS: ReadonlyArray<IntegrationOption> = [
  { value: "transaction.created", labelKey: "integrations.webhooks.events.transactionCreated" },
  { value: "budget.warning", labelKey: "integrations.webhooks.events.budgetWarning" },
  { value: "budget.exceeded", labelKey: "integrations.webhooks.events.budgetExceeded" },
  { value: "saving_goal.achieved", labelKey: "integrations.webhooks.events.savingGoalAchieved" },
  { value: "transaction.anomaly_detected", labelKey: "integrations.webhooks.events.anomalyDetected" },
  { value: "job.completed", labelKey: "integrations.webhooks.events.jobCompleted" },
  { value: "job.failed", labelKey: "integrations.webhooks.events.jobFailed" },
];
