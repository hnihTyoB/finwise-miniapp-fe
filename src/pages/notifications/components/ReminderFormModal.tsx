import React, { useEffect, useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { LocalizedDateInput } from "@/components/shared/LocalizedDateInput";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { TranslationFunction, useI18n } from "@/i18n";
import { businessWallTimeToIso, instantToBusinessDateTimeInput } from "@/lib/business-time";
import { CreateReminderInput, Reminder, ReminderFrequency, ReminderType } from "@/types/reminder";

const createSchema = (t: TranslationFunction) => z.object({
  type: z.enum(["GENERAL", "RECURRING_PAYMENT"]),
  title: z.string().trim().min(1, t("reminder.validation.titleRequired")).max(160, t("reminder.validation.titleMax")),
  message: z.string().max(2000, t("reminder.validation.messageMax")),
  remindAt: z.string().min(1, t("reminder.validation.remindAtRequired")),
  frequency: z.enum(["ONCE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  repeatInterval: z.number().int().min(1, t("reminder.validation.interval")).max(365, t("reminder.validation.interval")),
  endAt: z.string(),
  isActive: z.boolean(),
}).superRefine((values, context) => {
  if (!values.remindAt) return;
  const remindAt = new Date(businessWallTimeToIso(values.remindAt));
  if (values.frequency === "ONCE" && remindAt.getTime() <= Date.now()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["remindAt"], message: t("reminder.validation.future") });
  }
  if (values.frequency === "ONCE" && values.endAt) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["endAt"], message: t("reminder.validation.onceNoEnd") });
  }
  if (values.endAt && new Date(businessWallTimeToIso(values.endAt)) <= remindAt) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["endAt"], message: t("reminder.validation.endAfter") });
  }
});

type FormValues = z.infer<ReturnType<typeof createSchema>>;

interface ReminderFormModalProps {
  isOpen: boolean;
  reminder?: Reminder;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateReminderInput) => void;
}

function defaults(reminder?: Reminder): FormValues {
  return {
    type: reminder?.type || "GENERAL",
    title: reminder?.title || "",
    message: reminder?.message || "",
    remindAt: reminder ? instantToBusinessDateTimeInput(reminder.remindAt) : instantToBusinessDateTimeInput(new Date(Date.now() + 60 * 60 * 1000)),
    frequency: reminder?.frequency || "ONCE",
    repeatInterval: reminder?.repeatInterval || 1,
    endAt: reminder?.endAt ? instantToBusinessDateTimeInput(reminder.endAt) : "",
    isActive: reminder?.isActive ?? true,
  };
}

export const ReminderFormModal: React.FC<ReminderFormModalProps> = ({ isOpen, reminder, isSubmitting, onClose, onSubmit }) => {
  const { t } = useI18n();
  const schema = useMemo(() => createSchema(t), [t]);
  const defaultValues = useMemo(() => defaults(reminder), [reminder]);
  const formId = reminder ? `edit-reminder-${reminder.id}` : "create-reminder";
  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });
  const frequency = watch("frequency") as ReminderFrequency;
  const remindAt = watch("remindAt");
  const endAt = watch("endAt");

  useEffect(() => { if (isOpen) reset(defaultValues); }, [defaultValues, isOpen, reset]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={reminder ? t("reminder.editTitle") : t("reminder.createTitle")} footer={<><Button type="button" variant="ghost" className="px-4 text-sm" disabled={isSubmitting} onClick={onClose}>{t("common.cancel")}</Button><Button type="submit" form={formId} className="px-4 text-sm" disabled={isSubmitting}>{isSubmitting ? t("common.saving") : t("common.save")}</Button></>}>
      <form id={formId} className="flex flex-col gap-4" noValidate onSubmit={handleSubmit((values) => onSubmit({
        type: values.type as ReminderType,
        title: values.title.trim(),
        message: values.message.trim() || null,
        remindAt: businessWallTimeToIso(values.remindAt),
        frequency: values.frequency as ReminderFrequency,
        repeatInterval: values.frequency === "ONCE" ? 1 : values.repeatInterval,
        endAt: values.frequency === "ONCE" || !values.endAt ? null : businessWallTimeToIso(values.endAt),
        actionUrl: reminder?.actionUrl || null,
        isActive: values.isActive,
      }))}>
        <Select label={t("reminder.form.type")} disabled={isSubmitting} options={[{ value: "GENERAL", label: t("reminder.type.GENERAL") }, { value: "RECURRING_PAYMENT", label: t("reminder.type.RECURRING_PAYMENT") }]} error={errors.type?.message} {...register("type")} />
        <Input label={t("reminder.form.title")} maxLength={160} disabled={isSubmitting} placeholder={t("reminder.form.titlePlaceholder")} error={errors.title?.message} {...register("title")} />
        <div className="flex flex-col gap-2"><label htmlFor={`${formId}-message`} className="px-1 font-nunito text-sm font-semibold text-clay-text">{t("reminder.form.message")}</label><textarea id={`${formId}-message`} rows={3} maxLength={2000} disabled={isSubmitting} placeholder={t("reminder.form.messagePlaceholder")} className="w-full resize-none rounded-clay-sm border border-transparent bg-clay-bg px-4 py-3 font-nunito text-base text-clay-text shadow-clay-pressed transition-all duration-200 ease-in-out placeholder-clay-text-muted/65 focus:border-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/20 disabled:opacity-60" {...register("message")} />{errors.message?.message && <span className="px-1 font-nunito text-xs text-clay-expense">{errors.message.message}</span>}</div>
        <LocalizedDateInput type="datetime-local" value={remindAt} label={t("reminder.form.remindAt")} disabled={isSubmitting} error={errors.remindAt?.message} {...register("remindAt")} />
        <Select label={t("reminder.form.frequency")} disabled={isSubmitting} options={["ONCE", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"].map((value) => ({ value, label: t(`reminder.frequencyOption.${value}`) }))} error={errors.frequency?.message} {...register("frequency")} />
        {frequency !== "ONCE" && <><Input type="number" min={1} max={365} label={t("reminder.form.repeatInterval")} disabled={isSubmitting} error={errors.repeatInterval?.message} {...register("repeatInterval", { valueAsNumber: true })} /><LocalizedDateInput type="datetime-local" value={endAt} label={t("reminder.form.endAt")} disabled={isSubmitting} error={errors.endAt?.message} {...register("endAt")} /></>}
        <label className="flex cursor-pointer items-center gap-3 rounded-clay-sm bg-clay-bg p-3 shadow-clay-pressed"><input type="checkbox" className="h-4 w-4 accent-clay-primary" disabled={isSubmitting} {...register("isActive")} /><span><span className="block font-nunito text-sm font-bold text-clay-text">{t("reminder.form.active")}</span><span className="clay-caption block">{t("reminder.form.activeHint")}</span></span></label>
      </form>
    </Modal>
  );
};
