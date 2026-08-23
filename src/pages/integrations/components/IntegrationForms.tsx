import React, { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { useI18n } from "@/i18n";
import { businessWallTimeToIso, instantToBusinessDateTimeInput } from "@/lib/business-time";
import { CreateApiKeyInput, CreateWebhookInput, UpdateWebhookInput, WebhookEndpoint } from "@/types/integration";
import { API_KEY_SCOPE_OPTIONS, WEBHOOK_EVENT_OPTIONS } from "../options";
import {
  ApiKeyFormValues,
  createApiKeyFormSchema,
  createWebhookFormSchema,
  WebhookFormValues,
} from "../validation";

const fieldClass = "w-full rounded-clay-sm border border-transparent bg-clay-bg px-4 py-3 text-sm text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder:text-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20";

interface ApiKeyFormModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  allowedPermissions: string[];
  onClose: () => void;
  onSubmit: (input: CreateApiKeyInput) => Promise<void>;
}

export const ApiKeyFormModal: React.FC<ApiKeyFormModalProps> = ({
  isOpen,
  isSubmitting,
  allowedPermissions,
  onClose,
  onSubmit,
}) => {
  const { t } = useI18n();
  const schema = useMemo(() => createApiKeyFormSchema({
    nameRequired: t("integrations.apiKeys.form.nameRequired"),
    nameMax: t("integrations.apiKeys.form.nameMax"),
    permissionsRequired: t("integrations.apiKeys.form.permissionsRequired"),
    ipInvalid: t("integrations.apiKeys.form.ipInvalid"),
  }), [t]);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<ApiKeyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", permissions: [], ipWhitelist: "", expiresAt: "" },
  });
  const selectedPermissions = watch("permissions");
  const options = API_KEY_SCOPE_OPTIONS.filter((option) => allowedPermissions.includes(option.value));

  useEffect(() => {
    if (isOpen) reset({ name: "", permissions: [], ipWhitelist: "", expiresAt: "" });
  }, [isOpen, reset]);

  const togglePermission = (permission: string) => {
    const next = selectedPermissions.includes(permission)
      ? selectedPermissions.filter((value) => value !== permission)
      : [...selectedPermissions, permission];
    setValue("permissions", next, { shouldDirty: true, shouldValidate: true });
  };

  const submit = async (values: ApiKeyFormValues) => {
    const ipWhitelist = values.ipWhitelist.split(/[\n,]/).map((value) => value.trim()).filter(Boolean);
    await onSubmit({
      name: values.name.trim(),
      permissions: values.permissions,
      ipWhitelist,
      expiresAt: values.expiresAt ? businessWallTimeToIso(values.expiresAt) : null,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t("integrations.apiKeys.form.title")}
      footer={(
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting} className="px-4 text-sm">{t("common.cancel")}</Button>
          <Button type="submit" form="api-key-form" disabled={isSubmitting || options.length === 0} className="px-4 text-sm">
            {t(isSubmitting ? "common.processing" : "integrations.apiKeys.create")}
          </Button>
        </>
      )}
    >
      <form id="api-key-form" onSubmit={handleSubmit((values) => void submit(values))} className="space-y-4">
        <Input
          label={t("integrations.apiKeys.form.name")}
          placeholder={t("integrations.apiKeys.form.namePlaceholder")}
          error={errors.name?.message}
          maxLength={100}
          {...register("name")}
        />

        <fieldset>
          <legend className="px-1 text-sm font-bold text-clay-text">{t("integrations.apiKeys.form.permissions")}</legend>
          <p className="mb-2 px-1 text-xs text-clay-text-muted">{t("integrations.apiKeys.form.permissionsHint")}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {options.map((option) => (
              <label key={option.value} className="flex cursor-pointer items-start gap-2 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed transition-all duration-200 ease-in-out hover:text-clay-primary">
                <input
                  type="checkbox"
                  checked={selectedPermissions.includes(option.value)}
                  onChange={() => togglePermission(option.value)}
                  className="mt-1 h-4 w-4 accent-clay-primary"
                />
                <span><span className="block text-sm font-bold">{t(option.labelKey)}</span><span className="font-mono text-[10px] text-clay-text-muted">{option.value}</span></span>
              </label>
            ))}
          </div>
          {options.length === 0 && <p className="mt-2 text-xs font-bold text-clay-expense">{t("integrations.apiKeys.form.noScopes")}</p>}
          {errors.permissions?.message && <p className="mt-2 px-1 text-xs text-clay-expense">{errors.permissions.message}</p>}
        </fieldset>

        <div>
          <label htmlFor="api-key-ip-list" className="mb-2 block px-1 text-sm font-bold text-clay-text">{t("integrations.apiKeys.form.ipWhitelist")}</label>
          <textarea id="api-key-ip-list" rows={3} className={fieldClass} placeholder={t("integrations.apiKeys.form.ipPlaceholder")} {...register("ipWhitelist")} />
          <p className="mt-1 px-1 text-xs text-clay-text-muted">{t("integrations.apiKeys.form.ipHint")}</p>
          {errors.ipWhitelist?.message && <p className="mt-1 px-1 text-xs text-clay-expense">{errors.ipWhitelist.message}</p>}
        </div>

        <LocalizedDateInput
          type="datetime-local"
          label={t("integrations.apiKeys.form.expiresAt")}
          error={errors.expiresAt?.message}
          min={instantToBusinessDateTimeInput()}
          {...register("expiresAt")}
        />
      </form>
    </Modal>
  );
};

interface WebhookFormModalProps {
  isOpen: boolean;
  isSubmitting: boolean;
  endpoint?: WebhookEndpoint;
  onClose: () => void;
  onSubmit: (submission: WebhookFormSubmission) => Promise<void>;
}

export type WebhookFormSubmission =
  | { mode: "create"; input: CreateWebhookInput }
  | { mode: "update"; input: UpdateWebhookInput };

export const WebhookFormModal: React.FC<WebhookFormModalProps> = ({ isOpen, isSubmitting, endpoint, onClose, onSubmit }) => {
  const { t } = useI18n();
  const schema = useMemo(() => createWebhookFormSchema({
    urlInvalid: t("integrations.webhooks.form.urlInvalid"),
    descriptionMax: t("integrations.webhooks.form.descriptionMax"),
    eventsRequired: t("integrations.webhooks.form.eventsRequired"),
  }), [t]);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<WebhookFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { url: "", description: "", events: ["job.completed", "job.failed"], status: "ACTIVE" },
  });
  const selectedEvents = watch("events");

  useEffect(() => {
    if (!isOpen) return;
    reset({
      url: endpoint?.url || "",
      description: endpoint?.description || "",
      events: endpoint?.events || ["job.completed", "job.failed"],
      status: endpoint?.status || "ACTIVE",
    });
  }, [endpoint, isOpen, reset]);

  const toggleEvent = (eventName: string) => {
    const next = selectedEvents.includes(eventName)
      ? selectedEvents.filter((value) => value !== eventName)
      : [...selectedEvents, eventName];
    setValue("events", next, { shouldDirty: true, shouldValidate: true });
  };

  const submit = async (values: WebhookFormValues) => {
    const baseInput: CreateWebhookInput = {
      url: values.url.trim(),
      description: values.description.trim(),
      events: values.events,
    };
    await onSubmit(endpoint
      ? { mode: "update", input: { ...baseInput, status: values.status } }
      : { mode: "create", input: baseInput });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(endpoint ? "integrations.webhooks.form.editTitle" : "integrations.webhooks.form.createTitle")}
      footer={(
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting} className="px-4 text-sm">{t("common.cancel")}</Button>
          <Button type="submit" form="webhook-form" disabled={isSubmitting} className="px-4 text-sm">{t(isSubmitting ? "common.processing" : "common.save")}</Button>
        </>
      )}
    >
      <form id="webhook-form" onSubmit={handleSubmit((values) => void submit(values))} className="space-y-4">
        <Input label={t("integrations.webhooks.form.url")} placeholder="https://api.example.com/webhooks/finwise" error={errors.url?.message} {...register("url")} />

        <div>
          <label htmlFor="webhook-description" className="mb-2 block px-1 text-sm font-bold text-clay-text">{t("integrations.webhooks.form.description")}</label>
          <textarea id="webhook-description" rows={2} maxLength={255} className={fieldClass} placeholder={t("integrations.webhooks.form.descriptionPlaceholder")} {...register("description")} />
          {errors.description?.message && <p className="mt-1 px-1 text-xs text-clay-expense">{errors.description.message}</p>}
        </div>

        <fieldset>
          <legend className="px-1 text-sm font-bold text-clay-text">{t("integrations.webhooks.form.events")}</legend>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {WEBHOOK_EVENT_OPTIONS.map((option) => (
              <label key={option.value} className="flex cursor-pointer items-center gap-2 rounded-clay-sm bg-clay-bg p-3 text-sm shadow-clay-pressed transition-all duration-200 ease-in-out hover:text-clay-primary">
                <input type="checkbox" checked={selectedEvents.includes(option.value)} onChange={() => toggleEvent(option.value)} className="h-4 w-4 accent-clay-primary" />
                <span>{t(option.labelKey)}</span>
              </label>
            ))}
          </div>
          {errors.events?.message && <p className="mt-2 px-1 text-xs text-clay-expense">{errors.events.message}</p>}
        </fieldset>

        {endpoint && (
          <label className="flex items-center justify-between rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed">
            <span><span className="block text-sm font-bold text-clay-text">{t("integrations.webhooks.form.active")}</span><span className="text-xs text-clay-text-muted">{t("integrations.webhooks.form.activeHint")}</span></span>
            <input type="checkbox" checked={watch("status") === "ACTIVE"} onChange={(event) => setValue("status", event.target.checked ? "ACTIVE" : "DISABLED", { shouldDirty: true })} className="h-5 w-5 accent-clay-primary" />
          </label>
        )}
      </form>
    </Modal>
  );
};
