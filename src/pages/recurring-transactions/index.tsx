import React, { useState } from "react";
import { Header, Page, useSnackbar } from "zmp-ui";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  useCreateRecurringTransaction,
  useDeleteRecurringTransaction,
  usePauseRecurringTransaction,
  useRecurringTransactions,
  useResumeRecurringTransaction,
  useUpdateRecurringTransaction,
} from "@/hooks/use-recurring-transactions";
import { useI18n } from "@/i18n";
import { formatBusinessDate } from "@/lib/business-time";
import { getCategoryDisplayName } from "@/lib/category-format";
import {
  RecurringTransactionInput,
  RecurringTransactionSchedule,
} from "@/types/recurring-transaction";
import { RecurringTransactionDetailsModal } from "./components/RecurringTransactionDetailsModal";
import { RecurringTransactionFormModal } from "./components/RecurringTransactionFormModal";

const RecurringTransactionsPage: React.FC = () => {
  const { t, formatCurrency, intlLocale } = useI18n();
  const { openSnackbar } = useSnackbar();
  const query = useRecurringTransactions({ page: 1, limit: 100 });
  const createMutation = useCreateRecurringTransaction();
  const updateMutation = useUpdateRecurringTransaction();
  const pauseMutation = usePauseRecurringTransaction();
  const resumeMutation = useResumeRecurringTransaction();
  const deleteMutation = useDeleteRecurringTransaction();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringTransactionSchedule | undefined>();
  const [details, setDetails] = useState<RecurringTransactionSchedule | null>(null);
  const [deleting, setDeleting] = useState<RecurringTransactionSchedule | null>(null);
  const schedules = query.data?.data || [];
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const formatDate = (value: string) => formatBusinessDate(value, intlLocale, {
    day: "2-digit", month: "2-digit", year: "numeric",
  });

  const notifyError = () => openSnackbar({ type: "error", text: t("recurringTransactions.actionError") });

  const submit = async (input: RecurringTransactionInput) => {
    try {
      if (editing) await updateMutation.mutateAsync({ id: editing.id, input });
      else await createMutation.mutateAsync(input);
      setFormOpen(false);
      setEditing(undefined);
      openSnackbar({ type: "success", text: t("recurringTransactions.saveSuccess") });
    } catch { notifyError(); }
  };

  const toggle = async (schedule: RecurringTransactionSchedule) => {
    try {
      if (schedule.isActive) await pauseMutation.mutateAsync(schedule.id);
      else await resumeMutation.mutateAsync(schedule.id);
    } catch { notifyError(); }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteMutation.mutateAsync(deleting.id);
      setDeleting(null);
      openSnackbar({ type: "success", text: t("recurringTransactions.deleteSuccess") });
    } catch { notifyError(); }
  };

  return (
    <Page className="page min-h-screen bg-clay-bg pb-12">
      <Header title={t("recurringTransactions.pageTitle")} showBackIcon />
      <div className="mx-auto max-w-md space-y-5 p-4">
        <Card className="space-y-3 border border-clay-primary/30 p-5">
          <div>
            <h2 className="font-baloo text-base font-bold text-clay-primary">{t("recurringTransactions.bannerTitle")}</h2>
            <p className="mt-1 text-xs font-medium leading-relaxed text-clay-text-muted">{t("recurringTransactions.bannerDesc")}</p>
          </div>
          <Button fullWidth className="text-sm" onClick={() => { setEditing(undefined); setFormOpen(true); }}>{t("recurringTransactions.createButton")}</Button>
        </Card>

        {query.isLoading && <div className="space-y-3">{[0, 1, 2].map((item) => <div key={item} className="h-40 animate-pulse rounded-clay-lg bg-clay-surface shadow-clay-raised" />)}</div>}
        {query.isError && <Card className="space-y-3 p-5 text-center"><p className="text-sm font-bold text-clay-expense">{t("recurringTransactions.fetchError")}</p><Button variant="secondary" className="text-sm" onClick={() => void query.refetch()}>{t("common.retry")}</Button></Card>}
        {!query.isLoading && !query.isError && schedules.length === 0 && <Card className="p-6 text-center"><p className="font-baloo font-bold text-clay-text">{t("recurringTransactions.emptyTitle")}</p><p className="mt-1 text-xs text-clay-text-muted">{t("recurringTransactions.emptyDesc")}</p></Card>}

        <div className="space-y-3">
          {schedules.map((schedule) => (
            <Card key={schedule.id} className="space-y-4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-baloo text-base font-bold text-clay-text">{schedule.description || getCategoryDisplayName(schedule.category, t)}</h3>
                    <Badge type={schedule.isActive ? "income" : "default"}>{schedule.isActive ? t("recurringTransactions.active") : t("recurringTransactions.paused")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-clay-text-muted">{schedule.wallet.name} • {getCategoryDisplayName(schedule.category, t)}</p>
                </div>
                <p className={`font-baloo text-base font-bold ${schedule.type === "INCOME" ? "text-clay-income" : "text-clay-expense"}`}>{formatCurrency(Number(schedule.amount), schedule.wallet.currency)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-clay-sm bg-clay-bg p-3 text-xs shadow-clay-pressed">
                <div><span className="block text-clay-text-muted">{t("recurringTransactions.cycle")}</span><b className="text-clay-text">{t(`recurringTransactions.frequency.${schedule.frequency}`)} × {schedule.repeatInterval}</b></div>
                <div><span className="block text-clay-text-muted">{t("recurringTransactions.nextRun")}</span><b className="text-clay-text">{schedule.nextRunAt ? formatDate(schedule.nextRunAt) : "—"}</b></div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Button variant="secondary" className="px-2 py-2 text-xs" onClick={() => setDetails(schedule)}>{t("common.detail")}</Button>
                <Button variant="secondary" className="px-2 py-2 text-xs" onClick={() => { setEditing(schedule); setFormOpen(true); }}>{t("common.edit")}</Button>
                <Button variant="secondary" className="px-2 py-2 text-xs" disabled={pauseMutation.isPending || resumeMutation.isPending} onClick={() => void toggle(schedule)}>{schedule.isActive ? t("recurringTransactions.pause") : t("recurringTransactions.resume")}</Button>
                <Button variant="ghost" className="px-2 py-2 text-xs text-clay-expense" onClick={() => setDeleting(schedule)}>{t("common.delete")}</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <RecurringTransactionFormModal isOpen={formOpen} schedule={editing} isSubmitting={isSaving} onClose={() => { setFormOpen(false); setEditing(undefined); }} onSubmit={(input) => void submit(input)} />
      <RecurringTransactionDetailsModal schedule={details} onClose={() => setDetails(null)} />
      <Modal isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} title={t("recurringTransactions.deleteTitle")} footer={<><Button variant="ghost" className="text-sm" onClick={() => setDeleting(null)}>{t("common.cancel")}</Button><Button className="bg-clay-expense text-sm" disabled={deleteMutation.isPending} onClick={() => void remove()}>{t("common.delete")}</Button></>}>
        <p className="text-sm text-clay-text">{t("recurringTransactions.deleteConfirm")}</p>
      </Modal>
    </Page>
  );
};

export default RecurringTransactionsPage;
