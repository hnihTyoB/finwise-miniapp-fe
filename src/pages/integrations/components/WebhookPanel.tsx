import React, { useState } from "react";
import { useSnackbar } from "zmp-ui";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ClockIcon, EditIcon, NotificationIcon, PlusIcon, TransactionIcon, TrashIcon } from "@/components/ui/icons";
import {
  useCreateWebhook,
  useDeleteWebhook,
  useRetryWebhookDelivery,
  useTestWebhook,
  useUpdateWebhook,
  useWebhookDeliveries,
  useWebhooks,
} from "@/hooks/use-integrations";
import { getErrorMessage } from "@/lib/error-message";
import { WebhookDelivery, WebhookEndpoint } from "@/types/integration";
import { useI18n } from "@/i18n";
import { WebhookFormModal, WebhookFormSubmission } from "./IntegrationForms";
import { OneTimeSecretModal } from "./OneTimeSecretModal";

interface WebhookPanelProps {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canTest: boolean;
}

const deliveryBadge: Record<WebhookDelivery["status"], BadgeType> = {
  PENDING: "warning",
  SUCCESS: "income",
  FAILED: "expense",
};

const WebhookSkeleton: React.FC = () => (
  <div className="space-y-3" aria-hidden="true">
    {[0, 1].map((item) => <div key={item} className="h-52 animate-pulse rounded-clay-lg bg-clay-surface shadow-clay-raised" />)}
  </div>
);

interface DeliveryModalProps {
  endpoint: WebhookEndpoint | null;
  canRetry: boolean;
  onClose: () => void;
}

const DeliveryModal: React.FC<DeliveryModalProps> = ({ endpoint, canRetry, onClose }) => {
  const { t, formatDate } = useI18n();
  const { openSnackbar } = useSnackbar();
  const deliveriesQuery = useWebhookDeliveries(endpoint?.id || null);
  const retryMutation = useRetryWebhookDelivery();
  const deliveries = deliveriesQuery.data?.data ?? [];

  const retry = async (deliveryId: string) => {
    if (!endpoint) return;
    try {
      await retryMutation.mutateAsync({ endpointId: endpoint.id, deliveryId });
      openSnackbar({ type: "success", text: t("integrations.webhooks.deliveries.retrySuccess") });
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t("integrations.webhooks.deliveries.retryFailed")) });
    }
  };

  return (
    <Modal isOpen={Boolean(endpoint)} onClose={onClose} title={t("integrations.webhooks.deliveries.title")}>
      <div className="space-y-3">
        {endpoint && <p className="break-all rounded-clay-sm bg-clay-bg p-3 font-mono text-xs text-clay-primary shadow-clay-pressed">{endpoint.url}</p>}
        {deliveriesQuery.isLoading ? (
          <div className="space-y-2">{[0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-clay-sm bg-clay-bg" />)}</div>
        ) : deliveriesQuery.isError ? (
          <Card className="flex flex-col items-center gap-2 p-5 text-center"><p className="text-sm font-bold text-clay-expense">{t("integrations.webhooks.deliveries.loadFailed")}</p><Button variant="secondary" onClick={() => void deliveriesQuery.refetch()} className="text-sm">{t("common.retry")}</Button></Card>
        ) : deliveries.length === 0 ? (
          <Card className="p-6 text-center"><p className="font-baloo font-bold">{t("integrations.webhooks.deliveries.empty")}</p><p className="mt-1 text-xs text-clay-text-muted">{t("integrations.webhooks.deliveries.emptyHint")}</p></Card>
        ) : deliveries.map((delivery) => (
          <article key={delivery.id} className="space-y-2 rounded-clay-sm bg-clay-bg p-4 shadow-clay-pressed">
            <div className="flex items-start justify-between gap-2">
              <div><h4 className="font-mono text-xs font-bold text-clay-text">{delivery.event}</h4><p className="mt-0.5 font-mono text-[10px] text-clay-text-muted">{delivery.eventId}</p></div>
              <Badge type={deliveryBadge[delivery.status]}>{t(`integrations.status.${delivery.status}`)}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-clay-text-muted">{t("integrations.webhooks.deliveries.createdAt")}</dt><dd className="font-bold">{formatDate(delivery.createdAt, { dateStyle: "short", timeStyle: "short" })}</dd></div>
              <div><dt className="text-clay-text-muted">{t("integrations.webhooks.deliveries.attempts")}</dt><dd className="font-bold">{delivery.attemptCount}/{delivery.maxAttempts}{delivery.statusCode ? ` · HTTP ${delivery.statusCode}` : ""}</dd></div>
            </dl>
            {delivery.errorMessage && <p className="break-words rounded-clay-sm bg-clay-expense/10 p-2 text-xs text-clay-expense">{delivery.errorMessage}</p>}
            {canRetry && delivery.status === "FAILED" && (
              <Button variant="secondary" fullWidth disabled={retryMutation.isPending} onClick={() => void retry(delivery.id)} className="gap-2 py-2 text-xs"><ClockIcon size={15} />{t(retryMutation.isPending ? "common.processing" : "integrations.webhooks.deliveries.retry")}</Button>
            )}
          </article>
        ))}
      </div>
    </Modal>
  );
};

export const WebhookPanel: React.FC<WebhookPanelProps> = ({ canCreate, canUpdate, canDelete, canTest }) => {
  const { t, formatDate } = useI18n();
  const { openSnackbar } = useSnackbar();
  const webhooksQuery = useWebhooks(true);
  const createMutation = useCreateWebhook();
  const updateMutation = useUpdateWebhook();
  const deleteMutation = useDeleteWebhook();
  const testMutation = useTestWebhook();
  const [formEndpoint, setFormEndpoint] = useState<WebhookEndpoint | undefined>();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WebhookEndpoint | null>(null);
  const [deliveryEndpoint, setDeliveryEndpoint] = useState<WebhookEndpoint | null>(null);
  const [oneTimeSecret, setOneTimeSecret] = useState("");
  const webhooks = webhooksQuery.data?.data ?? [];

  const openCreateForm = () => {
    setFormEndpoint(undefined);
    setIsFormOpen(true);
  };

  const openEditForm = (endpoint: WebhookEndpoint) => {
    setFormEndpoint(endpoint);
    setIsFormOpen(true);
  };

  const saveWebhook = async (submission: WebhookFormSubmission) => {
    try {
      if (submission.mode === "update" && formEndpoint) {
        await updateMutation.mutateAsync({ id: formEndpoint.id, input: submission.input });
        openSnackbar({ type: "success", text: t("integrations.webhooks.updateSuccess") });
      } else {
        if (submission.mode !== "create") throw new Error("Webhook update target is missing");
        const response = await createMutation.mutateAsync(submission.input);
        setOneTimeSecret(response.data.secret);
        createMutation.reset();
        openSnackbar({ type: "success", text: t("integrations.webhooks.createSuccess") });
      }
      setIsFormOpen(false);
      setFormEndpoint(undefined);
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t(formEndpoint ? "integrations.webhooks.updateFailed" : "integrations.webhooks.createFailed")) });
    }
  };

  const deleteWebhook = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      openSnackbar({ type: "success", text: t("integrations.webhooks.deleteSuccess") });
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t("integrations.webhooks.deleteFailed")) });
    }
  };

  const testWebhook = async (endpoint: WebhookEndpoint) => {
    try {
      await testMutation.mutateAsync(endpoint.id);
      openSnackbar({ type: "success", text: t("integrations.webhooks.testSuccess") });
    } catch (error) {
      openSnackbar({ type: "error", text: getErrorMessage(error, t("integrations.webhooks.testFailed")) });
    }
  };

  return (
    <section aria-labelledby="webhook-heading" className="space-y-4">
      <Card className="overflow-hidden bg-clay-info/10 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="rounded-clay-sm bg-clay-info p-3 text-clay-on-primary shadow-clay-raised"><NotificationIcon size={26} /></span>
            <div><h2 id="webhook-heading" className="clay-title-h2">{t("integrations.webhooks.title")}</h2><p className="mt-1 text-sm text-clay-text-muted">{t("integrations.webhooks.subtitle")}</p></div>
          </div>
          {canCreate && <Button type="button" onClick={openCreateForm} className="shrink-0 gap-2 text-sm"><PlusIcon size={18} />{t("integrations.webhooks.create")}</Button>}
        </div>
      </Card>

      {webhooksQuery.isLoading ? <WebhookSkeleton /> : webhooksQuery.isError ? (
        <Card className="flex flex-col items-center gap-3 py-8 text-center"><p className="font-baloo font-bold text-clay-expense">{t("integrations.webhooks.loadFailed")}</p><Button variant="secondary" onClick={() => void webhooksQuery.refetch()} className="gap-2 text-sm"><ClockIcon size={18} />{t("common.retry")}</Button></Card>
      ) : webhooks.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-8 text-center"><span className="rounded-full bg-clay-info/10 p-4 text-clay-info shadow-clay-pressed"><NotificationIcon size={30} /></span><div><h3 className="clay-title-h3">{t("integrations.webhooks.emptyTitle")}</h3><p className="clay-caption mt-1">{t("integrations.webhooks.emptyHint")}</p></div>{canCreate && <Button onClick={openCreateForm} className="mt-1 text-sm">{t("integrations.webhooks.create")}</Button>}</Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {webhooks.map((endpoint) => (
            <Card key={endpoint.id} className="flex flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="break-all font-mono text-sm font-bold text-clay-primary">{endpoint.url}</h3>{endpoint.description && <p className="mt-1 text-xs text-clay-text-muted">{endpoint.description}</p>}</div>
                <Badge type={endpoint.status === "ACTIVE" ? "income" : "warning"}>{t(`integrations.status.${endpoint.status}`)}</Badge>
              </div>
              <div><p className="mb-2 text-xs font-bold uppercase tracking-wide text-clay-text-muted">{t("integrations.webhooks.subscribedEvents")}</p><div className="flex flex-wrap gap-1.5">{endpoint.events.map((event) => <span key={event} className="rounded-full bg-clay-info/10 px-2.5 py-1 font-mono text-[10px] text-clay-info">{event}</span>)}</div></div>
              <p className="text-xs text-clay-text-muted">{t("integrations.webhooks.updatedAt", { date: formatDate(endpoint.updatedAt, { dateStyle: "short", timeStyle: "short" }) })}</p>
              <div className="mt-auto grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setDeliveryEndpoint(endpoint)} className="gap-1 px-3 py-2 text-xs"><ClockIcon size={15} />{t("integrations.webhooks.deliveries.button")}</Button>
                {canTest && endpoint.status === "ACTIVE" && <Button variant="secondary" disabled={testMutation.isPending} onClick={() => void testWebhook(endpoint)} className="gap-1 px-3 py-2 text-xs"><TransactionIcon size={15} />{t("integrations.webhooks.test")}</Button>}
                {canUpdate && <Button variant="ghost" onClick={() => openEditForm(endpoint)} className="gap-1 px-3 py-2 text-xs"><EditIcon size={15} />{t("common.edit")}</Button>}
                {canDelete && <Button variant="ghost" onClick={() => setDeleteTarget(endpoint)} className="gap-1 px-3 py-2 text-xs text-clay-expense"><TrashIcon size={15} />{t("common.delete")}</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}

      <WebhookFormModal isOpen={isFormOpen} isSubmitting={createMutation.isPending || updateMutation.isPending} endpoint={formEndpoint} onClose={() => { setIsFormOpen(false); setFormEndpoint(undefined); }} onSubmit={saveWebhook} />
      <OneTimeSecretModal isOpen={Boolean(oneTimeSecret)} secret={oneTimeSecret} kind="webhook" onClose={() => setOneTimeSecret("")} />
      <DeliveryModal endpoint={deliveryEndpoint} canRetry={canUpdate} onClose={() => setDeliveryEndpoint(null)} />
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t("integrations.webhooks.deleteTitle")}
        footer={<><Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleteMutation.isPending} className="px-4 text-sm">{t("common.cancel")}</Button><Button onClick={() => void deleteWebhook()} disabled={deleteMutation.isPending} className="!bg-clay-expense px-4 text-sm">{t(deleteMutation.isPending ? "common.processing" : "common.delete")}</Button></>}
      >
        <p className="break-words text-sm text-clay-text">{t("integrations.webhooks.deleteConfirm", { url: deleteTarget?.url || "" })}</p>
      </Modal>
    </section>
  );
};
