import React, { useEffect, useMemo, useState } from "react";
import { Header, Page, useNavigate, useSnackbar } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Tabs } from "@/components/ui/Tabs";
import { IconGradients, NotificationIcon, PlusIcon } from "@/components/ui/icons";
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useNotificationSetting,
  useUnreadNotificationCount,
  useUpdateNotificationSetting,
} from "@/hooks/use-notifications";
import { useCreateReminder, useDailyTransactionReminder, useDeleteReminder, useReminders, useUpdateDailyTransactionReminder, useUpdateReminder } from "@/hooks/use-reminders";
import { useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { NotificationItem, NotificationPriority, NotificationQuery, NotificationType } from "@/types/notification";
import { CreateReminderInput, Reminder, ReminderQuery, ReminderType } from "@/types/reminder";
import { DailyTransactionReminderCard } from "./components/DailyTransactionReminderCard";
import { NotificationCard } from "./components/NotificationCard";
import { NotificationSettings } from "./components/NotificationSettings";
import { NotificationSkeleton } from "./components/NotificationSkeleton";
import { ReminderCard } from "./components/ReminderCard";
import { ReminderFormModal } from "./components/ReminderFormModal";

const PAGE_SIZE = 8;
type PageTab = "INBOX" | "REMINDERS" | "SETTINGS";
type ReadFilter = "ALL" | "UNREAD" | "READ";
type ActiveFilter = "ALL" | "ACTIVE" | "PAUSED";
type DeleteTarget = { kind: "notification"; item: NotificationItem } | { kind: "reminder"; item: Reminder } | null;

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t, formatDate } = useI18n();
  const [tab, setTab] = useState<PageTab>("INBOX");
  const [readFilter, setReadFilter] = useState<ReadFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<"ALL" | NotificationType>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | NotificationPriority>("ALL");
  const [notificationPage, setNotificationPage] = useState(1);
  const [reminderType, setReminderType] = useState<"ALL" | ReminderType>("ALL");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("ALL");
  const [reminderPage, setReminderPage] = useState(1);
  const [isReminderFormOpen, setIsReminderFormOpen] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder>();
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);

  const notificationQuery = useMemo<NotificationQuery>(() => ({
    ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
    ...(priorityFilter !== "ALL" ? { priority: priorityFilter } : {}),
    ...(readFilter !== "ALL" ? { isRead: readFilter === "READ" } : {}),
    page: notificationPage,
    limit: PAGE_SIZE,
  }), [notificationPage, priorityFilter, readFilter, typeFilter]);
  const reminderQuery = useMemo<ReminderQuery>(() => ({
    ...(reminderType !== "ALL" ? { type: reminderType } : {}),
    ...(activeFilter !== "ALL" ? { isActive: activeFilter === "ACTIVE" } : {}),
    page: reminderPage,
    limit: PAGE_SIZE,
  }), [activeFilter, reminderPage, reminderType]);

  const notificationsQuery = useNotifications(notificationQuery, tab === "INBOX");
  const unreadQuery = useUnreadNotificationCount();
  const settingQuery = useNotificationSetting(tab === "SETTINGS");
  const remindersQuery = useReminders(reminderQuery, tab === "REMINDERS");
  const markReadMutation = useMarkNotificationRead();
  const markAllMutation = useMarkAllNotificationsRead();
  const deleteNotificationMutation = useDeleteNotification();
  const updateSettingMutation = useUpdateNotificationSetting();
  const createReminderMutation = useCreateReminder();
  const updateReminderMutation = useUpdateReminder();
  const deleteReminderMutation = useDeleteReminder();
  const dailyReminderQuery = useDailyTransactionReminder(tab === "REMINDERS");
  const updateDailyReminderMutation = useUpdateDailyTransactionReminder();

  const notifications = notificationsQuery.data?.data || [];
  const reminders = remindersQuery.data?.data || [];
  const notificationPages = notificationsQuery.data?.meta.totalPages || 0;
  const reminderPages = remindersQuery.data?.meta.totalPages || 0;
  const unreadCount = unreadQuery.data?.data.count || 0;
  const mutationPending = markReadMutation.isPending || deleteNotificationMutation.isPending || updateReminderMutation.isPending || deleteReminderMutation.isPending;

  useEffect(() => setNotificationPage(1), [priorityFilter, readFilter, typeFilter]);
  useEffect(() => setReminderPage(1), [activeFilter, reminderType]);
  useEffect(() => { if (notificationPages > 0 && notificationPage > notificationPages) setNotificationPage(notificationPages); }, [notificationPage, notificationPages]);
  useEffect(() => { if (reminderPages > 0 && reminderPage > reminderPages) setReminderPage(reminderPages); }, [reminderPage, reminderPages]);

  const showError = (error: unknown, key: string) => openSnackbar({ type: "error", text: getErrorMessage(error, t(key)) });
  const markRead = (id: string, after?: () => void) => markReadMutation.mutate(id, { onSuccess: after, onError: (error) => showError(error, "notification.actionFailed") });
  const openNotification = (item: NotificationItem) => {
    const go = () => {
      if (!item.actionUrl) return;
      if (/^https:\/\//i.test(item.actionUrl)) window.open(item.actionUrl, "_blank", "noopener,noreferrer");
      else {
        const transactionPathMatch = item.actionUrl.match(/^\/transactions\/([^/?#]+)/);
        const statementJobMatch = item.actionUrl.match(/^\/statements\/jobs\/([^/?#]+)/);
        const recurringIdMatch = item.actionUrl.match(/[?&]id=([^/?#&]+)/);

        const dataTransactionId = item.data?.transactionId;
        const transactionId = typeof dataTransactionId === "string"
          ? dataTransactionId
          : item.sourceType === "TRANSACTION" && item.sourceId
            ? item.sourceId
            : transactionPathMatch?.[1];

        const dataScheduleId = item.data?.scheduleId;
        const scheduleId = typeof dataScheduleId === "string"
          ? dataScheduleId
          : recurringIdMatch?.[1];

        const dataJobId = (item.data as any)?.statementJobId || (item.data as any)?.jobId;
        const statementJobId = typeof dataJobId === "string"
          ? dataJobId
          : statementJobMatch?.[1] || (item.sourceType === "SYSTEM" ? item.sourceId : undefined);

        navigate(
          transactionPathMatch ? "/transactions" : item.actionUrl,
          {
            state: {
              fromNotifications: true,
              ...(transactionId ? { transactionId } : {}),
              ...(scheduleId ? { scheduleId } : {}),
              ...(statementJobId ? { statementJobId } : {}),
            },
          },
        );
      }
    };
    if (item.readAt) go(); else markRead(item.id, go);
  };

  const handleReminderSubmit = (input: CreateReminderInput) => {
    const close = () => { setIsReminderFormOpen(false); setEditingReminder(undefined); };
    if (editingReminder) {
      updateReminderMutation.mutate({ id: editingReminder.id, input }, { onSuccess: () => { close(); openSnackbar({ type: "success", text: t("reminder.updateSuccess") }); }, onError: (error) => showError(error, "reminder.saveFailed") });
    } else {
      createReminderMutation.mutate(input, { onSuccess: () => { close(); openSnackbar({ type: "success", text: t("reminder.createSuccess") }); }, onError: (error) => showError(error, "reminder.saveFailed") });
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "notification") {
      deleteNotificationMutation.mutate(deleteTarget.item.id, { onSuccess: () => { setDeleteTarget(null); openSnackbar({ type: "success", text: t("notification.deleteSuccess") }); }, onError: (error) => showError(error, "notification.actionFailed") });
    } else {
      deleteReminderMutation.mutate(deleteTarget.item.id, { onSuccess: () => { setDeleteTarget(null); openSnackbar({ type: "success", text: t("reminder.deleteSuccess") }); }, onError: (error) => showError(error, "reminder.deleteFailed") });
    }
  };

  const renderState = (kind: "notification" | "reminder", isLoading: boolean, isError: boolean, isEmpty: boolean, refetch: () => void) => {
    if (isLoading) return <div className="flex flex-col gap-3" aria-label={t(`${kind}.loading`)}><NotificationSkeleton /><NotificationSkeleton /><NotificationSkeleton /></div>;
    if (isError) return <Card className="flex flex-col items-center gap-3 py-9 text-center"><div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">!</div><div><h3 className="clay-title-h3">{t(`${kind}.loadFailed`)}</h3><p className="clay-caption mt-1">{t(`${kind}.connectionFailed`)}</p></div><Button variant="secondary" className="text-sm" onClick={refetch}>{t("common.retry")}</Button></Card>;
    if (isEmpty) return <Card className="flex flex-col items-center gap-4 py-9 text-center"><div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-primary/15 shadow-clay-pressed"><NotificationIcon size={34} /></div><div><h3 className="clay-title-h3">{t(`${kind}.empty`)}</h3><p className="clay-caption mt-1 max-w-xs">{t(`${kind}.emptyHint`)}</p></div>{kind === "reminder" && <Button className="text-sm" onClick={() => setIsReminderFormOpen(true)}>{t("reminder.createFirst")}</Button>}</Card>;
    return null;
  };

  return (
    <Page className="page">
      <Header title={t("notification.header")} showBackIcon onBackClick={() => navigate("/")} />
      <IconGradients />
      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary"><div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-clay-warning/25" /><div className="absolute -bottom-12 left-20 h-28 w-28 rounded-full bg-clay-on-primary/10" /><div className="relative flex items-start justify-between gap-3"><div><div className="mb-2 flex h-12 w-12 items-center justify-center rounded-clay bg-clay-warning shadow-clay-raised"><NotificationIcon size={29} /></div><p className="font-nunito text-sm font-bold text-clay-on-primary">{t("notification.overview")}</p><p className="font-baloo text-3xl font-bold text-clay-on-primary">{unreadQuery.isLoading ? "—" : unreadCount}</p><p className="font-nunito text-xs font-semibold text-clay-on-primary/80">{t("notification.unreadCount")}</p></div>{tab === "REMINDERS" && <Button variant="secondary" className="gap-1 px-4 py-2 text-sm" onClick={() => { setEditingReminder(undefined); setIsReminderFormOpen(true); }}><PlusIcon size={17} />{t("reminder.createShort")}</Button>}</div></Card>

        <Tabs activeTab={tab} onChange={(key) => setTab(key as PageTab)} tabs={[{ key: "INBOX", label: t("notification.tabs.inbox") }, { key: "REMINDERS", label: t("notification.tabs.reminders") }, { key: "SETTINGS", label: t("notification.tabs.settings") }]} />

        {tab === "INBOX" && <>
          <Card className="flex flex-col gap-3 p-4"><Tabs activeTab={readFilter} onChange={(key) => setReadFilter(key as ReadFilter)} tabs={[{ key: "ALL", label: t("notification.filter.all") }, { key: "UNREAD", label: t("notification.filter.unread") }, { key: "READ", label: t("notification.filter.read") }]} /><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><Select label={t("notification.filter.type")} value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as "ALL" | NotificationType)} options={[{ value: "ALL", label: t("notification.filter.allTypes") }, ...(["BUDGET_NEAR_LIMIT", "BUDGET_EXCEEDED", "SAVING_GOAL_NEAR_TARGET", "SAVING_GOAL_ACHIEVED", "SAVING_GOAL_DUE_SOON", "RECURRING_PAYMENT_DUE", "UNUSUAL_TRANSACTION", "USER_REMINDER", "DEBT_PAYMENT_DUE", "SYSTEM"] as NotificationType[]).map((value) => ({ value, label: t(`notification.type.${value}`) }))]} /><Select label={t("notification.filter.priority")} value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as "ALL" | NotificationPriority)} options={[{ value: "ALL", label: t("notification.filter.allPriorities") }, ...(["LOW", "NORMAL", "HIGH", "CRITICAL"] as NotificationPriority[]).map((value) => ({ value, label: t(`notification.priority.${value}`) }))]} /></div>{unreadCount > 0 && <Button variant="ghost" className="self-end px-3 text-sm" disabled={markAllMutation.isPending} onClick={() => markAllMutation.mutate(undefined, { onSuccess: () => openSnackbar({ type: "success", text: t("notification.markAllSuccess") }), onError: (error) => showError(error, "notification.actionFailed") })}>{markAllMutation.isPending ? t("common.processing") : t("notification.markAllRead")}</Button>}</Card>
          <section className="flex flex-col gap-3" aria-labelledby="notification-list-title"><div className="flex items-center justify-between px-1"><div><h2 id="notification-list-title" className="clay-title-h2">{t("notification.list")}</h2><p className="clay-caption">{t("common.results", { count: notificationsQuery.data?.meta.total || 0 })}</p></div>{notificationsQuery.isFetching && !notificationsQuery.isLoading && <span className="clay-caption animate-pulse">{t("notification.syncing")}</span>}</div>{renderState("notification", notificationsQuery.isLoading, notificationsQuery.isError, notifications.length === 0, () => { void notificationsQuery.refetch(); })}{notifications.map((item) => <NotificationCard key={item.id} notification={item} isProcessing={mutationPending} onOpen={() => openNotification(item)} onMarkRead={() => markRead(item.id)} onDelete={() => setDeleteTarget({ kind: "notification", item })} />)}{notificationPages > 1 && <nav className="flex items-center justify-between gap-3 pt-2" aria-label={t("notification.paginationLabel")}><Button variant="secondary" className="px-4 text-sm" disabled={notificationPage <= 1 || notificationsQuery.isFetching} onClick={() => setNotificationPage((value) => value - 1)}>{t("common.previous")}</Button><span className="font-nunito text-sm font-bold text-clay-text">{t("common.pageOf", { page: notificationPage, total: notificationPages })}</span><Button variant="secondary" className="px-4 text-sm" disabled={notificationPage >= notificationPages || notificationsQuery.isFetching} onClick={() => setNotificationPage((value) => value + 1)}>{t("common.next")}</Button></nav>}</section>
        </>}

        {tab === "REMINDERS" && <><Card className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2"><Select label={t("reminder.filter.type")} value={reminderType} onChange={(event) => setReminderType(event.target.value as "ALL" | ReminderType)} options={[{ value: "ALL", label: t("reminder.filter.allTypes") }, { value: "GENERAL", label: t("reminder.type.GENERAL") }, { value: "RECURRING_PAYMENT", label: t("reminder.type.RECURRING_PAYMENT") }]} /><Select label={t("reminder.filter.status")} value={activeFilter} onChange={(event) => setActiveFilter(event.target.value as ActiveFilter)} options={[{ value: "ALL", label: t("reminder.filter.allStatuses") }, { value: "ACTIVE", label: t("reminder.active") }, { value: "PAUSED", label: t("reminder.paused") }]} /></Card><DailyTransactionReminderCard reminder={dailyReminderQuery.data} isLoading={dailyReminderQuery.isLoading} isSaving={updateDailyReminderMutation.isPending} onUpdate={(payload) => updateDailyReminderMutation.mutate(payload, { onSuccess: () => openSnackbar({ type: "success", text: t(payload.isActive ? "reminder.daily.saveSuccess" : "reminder.daily.saveDisabled") }), onError: (error) => showError(error, "reminder.saveFailed") })} /><section className="flex flex-col gap-3" aria-labelledby="reminder-list-title"><div className="flex items-center justify-between px-1"><div><h2 id="reminder-list-title" className="clay-title-h2">{t("reminder.list")}</h2><p className="clay-caption">{t("common.results", { count: remindersQuery.data?.meta.total || 0 })}</p></div>{remindersQuery.isFetching && !remindersQuery.isLoading && <span className="clay-caption animate-pulse">{t("reminder.syncing")}</span>}</div>{renderState("reminder", remindersQuery.isLoading, remindersQuery.isError, reminders.length === 0, () => { void remindersQuery.refetch(); })}{reminders.map((item) => <ReminderCard key={item.id} reminder={item} t={t} formatDate={formatDate} isProcessing={mutationPending} onEdit={() => { setEditingReminder(item); setIsReminderFormOpen(true); }} onToggle={() => updateReminderMutation.mutate({ id: item.id, input: { isActive: !item.isActive } }, { onSuccess: () => openSnackbar({ type: "success", text: t(item.isActive ? "reminder.pauseSuccess" : "reminder.resumeSuccess") }), onError: (error) => showError(error, "reminder.saveFailed") })} onDelete={() => setDeleteTarget({ kind: "reminder", item })} />)}{reminderPages > 1 && <nav className="flex items-center justify-between gap-3 pt-2" aria-label={t("reminder.paginationLabel")}><Button variant="secondary" className="px-4 text-sm" disabled={reminderPage <= 1 || remindersQuery.isFetching} onClick={() => setReminderPage((value) => value - 1)}>{t("common.previous")}</Button><span className="font-nunito text-sm font-bold text-clay-text">{t("common.pageOf", { page: reminderPage, total: reminderPages })}</span><Button variant="secondary" className="px-4 text-sm" disabled={reminderPage >= reminderPages || remindersQuery.isFetching} onClick={() => setReminderPage((value) => value + 1)}>{t("common.next")}</Button></nav>}</section></>}

        {tab === "SETTINGS" && <>{settingQuery.isLoading && <div className="flex flex-col gap-3"><NotificationSkeleton /><NotificationSkeleton /></div>}{settingQuery.isError && renderState("notification", false, true, false, () => { void settingQuery.refetch(); })}{settingQuery.data?.data && <NotificationSettings setting={settingQuery.data.data} isSaving={updateSettingMutation.isPending} onSave={(setting) => updateSettingMutation.mutate(setting, { onSuccess: () => openSnackbar({ type: "success", text: t("notification.settings.saveSuccess") }), onError: (error) => showError(error, "notification.settings.saveFailed") })} />}</>}
      </main>

      <ReminderFormModal isOpen={isReminderFormOpen} reminder={editingReminder} isSubmitting={createReminderMutation.isPending || updateReminderMutation.isPending} onClose={() => { setIsReminderFormOpen(false); setEditingReminder(undefined); }} onSubmit={handleReminderSubmit} />
      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title={deleteTarget?.kind === "reminder" ? t("reminder.deleteTitle") : t("notification.deleteTitle")} footer={<><Button variant="ghost" className="px-4 text-sm" disabled={deleteNotificationMutation.isPending || deleteReminderMutation.isPending} onClick={() => setDeleteTarget(null)}>{t("common.cancel")}</Button><Button className="!bg-clay-expense px-4 text-sm" disabled={deleteNotificationMutation.isPending || deleteReminderMutation.isPending} onClick={confirmDelete}>{t("common.delete")}</Button></>}><p className="clay-body">{deleteTarget?.kind === "reminder" ? t("reminder.deleteHint") : t("notification.deleteHint")}</p></Modal>
    </Page>
  );
};

export default NotificationsPage;
