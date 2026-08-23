import React, { useState } from "react";
import { useSnackbar } from "zmp-ui";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ClockIcon, KeyIcon, PlusIcon, ShieldIcon, TrashIcon } from "@/components/ui/icons";
import { getErrorMessage } from "@/lib/error-message";
import { useCreateApiKey, useApiKeys, useRevokeApiKey } from "@/hooks/use-integrations";
import { ApiKey, ApiKeyStatus, CreateApiKeyInput } from "@/types/integration";
import { useI18n } from "@/i18n";
import { ApiKeyFormModal } from "./IntegrationForms";
import { OneTimeSecretModal } from "./OneTimeSecretModal";

interface ApiKeyPanelProps {
  canCreate: boolean;
  canDelete: boolean;
  allowedPermissions: string[];
}

const statusBadge: Record<ApiKey["status"], BadgeType> = {
  ACTIVE: "income",
  REVOKED: "expense",
  EXPIRED: "warning",
};

const ApiKeySkeleton: React.FC = () => (
  <div className="space-y-3" aria-hidden="true">
    {[0, 1].map((item) => <div key={item} className="h-44 animate-pulse rounded-clay-lg bg-clay-surface shadow-clay-raised" />)}
  </div>
);

function getEffectiveStatus(apiKey: ApiKey): ApiKeyStatus {
  if (apiKey.status === "ACTIVE" && apiKey.expiresAt && new Date(apiKey.expiresAt).getTime() <= Date.now()) {
    return "EXPIRED";
  }
  return apiKey.status;
}

export const ApiKeyPanel: React.FC<ApiKeyPanelProps> = ({ canCreate, canDelete, allowedPermissions }) => {
  const { t, formatDate } = useI18n();
  const { openSnackbar } = useSnackbar();
  const apiKeysQuery = useApiKeys(true);
  const createMutation = useCreateApiKey();
  const revokeMutation = useRevokeApiKey();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [oneTimeKey, setOneTimeKey] = useState("");
  const apiKeys = apiKeysQuery.data?.data ?? [];

  const createApiKey = async (input: CreateApiKeyInput) => {
    try {
      const response = await createMutation.mutateAsync(input);
      setIsFormOpen(false);
      setOneTimeKey(response.data.rawKey);
      createMutation.reset();
      openSnackbar({ type: "success", text: t("integrations.apiKeys.createSuccess") });
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t("integrations.apiKeys.createFailed")) });
    }
  };

  const revokeApiKey = async () => {
    if (!revokeTarget) return;
    try {
      await revokeMutation.mutateAsync(revokeTarget.id);
      setRevokeTarget(null);
      openSnackbar({ type: "success", text: t("integrations.apiKeys.revokeSuccess") });
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t("integrations.apiKeys.revokeFailed")) });
    }
  };

  return (
    <section aria-labelledby="api-key-heading" className="space-y-4">
      <Card className="overflow-hidden bg-clay-primary/10 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-clay-sm bg-clay-primary p-3 text-clay-on-primary shadow-clay-raised"><KeyIcon size={26} /></span>
            <div>
              <h2 id="api-key-heading" className="clay-title-h2">{t("integrations.apiKeys.title")}</h2>
              <p className="mt-1 text-sm text-clay-text-muted">{t("integrations.apiKeys.subtitle")}</p>
            </div>
          </div>
          {canCreate && (
            <Button type="button" onClick={() => setIsFormOpen(true)} className="shrink-0 gap-2 text-sm">
              <PlusIcon size={18} /> {t("integrations.apiKeys.create")}
            </Button>
          )}
        </div>
      </Card>

      <Card className="flex items-start gap-3 bg-clay-info/10 p-4">
        <ShieldIcon size={22} className="mt-0.5 shrink-0 text-clay-info" />
        <p className="text-xs leading-relaxed text-clay-text-muted">{t("integrations.apiKeys.securityHint")}</p>
      </Card>

      {apiKeysQuery.isLoading ? <ApiKeySkeleton /> : apiKeysQuery.isError ? (
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="font-baloo font-bold text-clay-expense">{t("integrations.apiKeys.loadFailed")}</p>
          <Button variant="secondary" onClick={() => void apiKeysQuery.refetch()} className="gap-2 text-sm"><ClockIcon size={18} />{t("common.retry")}</Button>
        </Card>
      ) : apiKeys.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="rounded-full bg-clay-primary/10 p-4 text-clay-primary shadow-clay-pressed"><KeyIcon size={30} /></span>
          <div><h3 className="clay-title-h3">{t("integrations.apiKeys.emptyTitle")}</h3><p className="clay-caption mt-1">{t("integrations.apiKeys.emptyHint")}</p></div>
          {canCreate && <Button onClick={() => setIsFormOpen(true)} className="mt-1 text-sm">{t("integrations.apiKeys.create")}</Button>}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {apiKeys.map((apiKey) => (
            <Card key={apiKey.id} className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-baloo text-lg font-bold text-clay-text">{apiKey.name}</h3>
                  <code className="mt-1 block text-xs text-clay-primary">{apiKey.keyPrefix}••••••••</code>
                </div>
                <Badge type={statusBadge[getEffectiveStatus(apiKey)]}>{t(`integrations.status.${getEffectiveStatus(apiKey)}`)}</Badge>
              </div>

              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-clay-text-muted">{t("integrations.apiKeys.permissions")}</p>
                <div className="flex flex-wrap gap-1.5">
                  {apiKey.permissions.length > 0
                    ? apiKey.permissions.map((permission) => <span key={permission} className="rounded-full bg-clay-primary/10 px-2.5 py-1 font-mono text-[10px] text-clay-primary">{permission}</span>)
                    : <span className="rounded-full bg-clay-warning/15 px-2.5 py-1 text-[10px] font-bold text-clay-warning">{t("integrations.apiKeys.unscoped")}</span>}
                </div>
              </div>

              <div><p className="mb-1 text-xs font-bold text-clay-text-muted">{t("integrations.apiKeys.ipWhitelist")}</p><p className="break-words font-mono text-xs text-clay-text">{apiKey.ipWhitelist.length > 0 ? apiKey.ipWhitelist.join(", ") : t("integrations.apiKeys.anyIp")}</p></div>

              <dl className="grid grid-cols-2 gap-3 rounded-clay-sm bg-clay-bg p-3 text-xs shadow-clay-pressed">
                <div><dt className="text-clay-text-muted">{t("integrations.apiKeys.lastUsed")}</dt><dd className="mt-1 font-bold text-clay-text">{apiKey.lastUsedAt ? formatDate(apiKey.lastUsedAt, { dateStyle: "short", timeStyle: "short" }) : t("integrations.apiKeys.never")}</dd></div>
                <div><dt className="text-clay-text-muted">{t("integrations.apiKeys.expires")}</dt><dd className="mt-1 flex items-center gap-1 font-bold text-clay-text"><ClockIcon size={13} />{apiKey.expiresAt ? formatDate(apiKey.expiresAt, { dateStyle: "short" }) : t("integrations.apiKeys.noExpiry")}</dd></div>
              </dl>

              {canDelete && getEffectiveStatus(apiKey) === "ACTIVE" && (
                <Button variant="ghost" fullWidth onClick={() => setRevokeTarget(apiKey)} className="gap-2 text-sm text-clay-expense"><TrashIcon size={17} />{t("integrations.apiKeys.revoke")}</Button>
              )}
            </Card>
          ))}
        </div>
      )}

      <ApiKeyFormModal
        isOpen={isFormOpen}
        isSubmitting={createMutation.isPending}
        allowedPermissions={allowedPermissions}
        onClose={() => setIsFormOpen(false)}
        onSubmit={createApiKey}
      />
      <OneTimeSecretModal isOpen={Boolean(oneTimeKey)} secret={oneTimeKey} kind="apiKey" onClose={() => setOneTimeKey("")} />
      <Modal
        isOpen={Boolean(revokeTarget)}
        onClose={() => setRevokeTarget(null)}
        title={t("integrations.apiKeys.revokeTitle")}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setRevokeTarget(null)} disabled={revokeMutation.isPending} className="px-4 text-sm">{t("common.cancel")}</Button>
            <Button onClick={() => void revokeApiKey()} disabled={revokeMutation.isPending} className="!bg-clay-expense px-4 text-sm">{t(revokeMutation.isPending ? "common.processing" : "integrations.apiKeys.revoke")}</Button>
          </>
        )}
      >
        <p className="text-sm text-clay-text">{t("integrations.apiKeys.revokeConfirm", { name: revokeTarget?.name || "" })}</p>
      </Modal>
    </section>
  );
};
