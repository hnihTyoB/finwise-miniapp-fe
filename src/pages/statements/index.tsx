import React, { useMemo, useState } from "react";
import { Header, Page, useLocation, useNavigate, useParams } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconGradients, PlusIcon, ReportIcon } from "@/components/ui/icons";
import { useStatementHistory, useStatementJob } from "@/hooks/use-statements";
import { useWallets } from "@/hooks/use-wallets";
import { useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { ExportStatementModal } from "./components/ExportStatementModal";
import { StatementJobCard } from "./components/StatementJobCard";
import { StatementSkeleton } from "./components/StatementSkeleton";

const PAGE_SIZE = 6;

export const StatementHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ id?: string }>();
  const { t } = useI18n();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  const targetJobId = params.id || (location.state as any)?.statementJobId;
  const targetJobQuery = useStatementJob(targetJobId || "", {
    enabled: Boolean(targetJobId),
  });

  const historyQuery = useStatementHistory(page, PAGE_SIZE);
  const walletsQuery = useWallets({
    includeArchived: true,
    sortBy: "name",
    order: "asc",
    page: 1,
    limit: 100,
  });

  const walletMap = useMemo(() => {
    const map = new Map<string, string>();
    walletsQuery.data?.data.forEach((w) => {
      map.set(w.id, `${w.name} (${w.currency})`);
    });
    return map;
  }, [walletsQuery.data?.data]);

  const items = historyQuery.data?.data || [];
  const totalItems = historyQuery.data?.meta.total || 0;
  const totalPages = historyQuery.data?.meta.totalPages || 0;

  const isTargetInList = useMemo(
    () => Boolean(targetJobId && items.some((job) => job.jobId === targetJobId)),
    [targetJobId, items],
  );

  const activeJobsCount = useMemo(
    () => items.filter((job) => job.status === "PENDING" || job.status === "PROCESSING").length,
    [items],
  );

  const handleBack = () => {
    if ((location.state as any)?.fromNotifications) {
      navigate("/notifications");
    } else if (params.id) {
      navigate("/statements");
    } else {
      navigate("/");
    }
  };


  return (
    <Page className="page">
      <Header
        title={t("statement.pageTitle") || "Xuất sao kê giao dịch"}
        showBackIcon
        onBackClick={handleBack}
      />
      <IconGradients />

      <main className="mx-auto mt-4 flex w-full max-w-lg flex-col gap-5 pb-12">
        {/* Claymorphic Hero Overview Card */}
        <Card className="relative overflow-hidden !bg-clay-primary-dark p-5 !text-clay-on-primary">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-clay-income/20" />
          <div className="absolute -bottom-10 right-14 h-24 w-24 rounded-full bg-clay-on-primary/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-clay bg-clay-info shadow-clay-raised">
                <ReportIcon size={28} />
              </div>
              <p className="font-nunito text-sm font-bold text-clay-on-primary">
                {t("statement.heroTitle") || "Tổng quan sao kê"}
              </p>
              <p className="font-baloo text-3xl font-bold text-clay-on-primary">
                {historyQuery.isLoading ? "—" : totalItems}
              </p>
              <p className="font-nunito text-xs font-semibold text-clay-on-primary/80">
                {t("statement.pageSubtitle") || "Kết xuất bất đồng bộ Excel, PDF và CSV"}
              </p>

              {activeJobsCount > 0 && (
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-clay-warning px-3 py-1 font-nunito text-xs font-bold text-clay-on-status">
                  <span className="h-2 w-2 animate-ping rounded-full bg-clay-text" />
                  {t("statement.activeCount", { count: activeJobsCount }) || `${activeJobsCount} yêu cầu đang xử lý...`}
                </span>
              )}
            </div>

            <Button
              shape="pill"
              variant="secondary"
              className="gap-1.5 px-4 py-2 text-sm font-bold shrink-0"
              onClick={() => setIsModalOpen(true)}
            >
              <PlusIcon size={17} /> {t("statement.newExportBtn") || "Xuất mới"}
            </Button>
          </div>
        </Card>

        {/* Feature Information Pill */}
        <Card className="flex items-center gap-3 p-3.5 bg-clay-surface border border-clay-highlight/50 shadow-clay-raised">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-clay-sm bg-clay-primary/15 text-clay-primary">
            <ReportIcon size={20} />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-baloo text-xs font-bold text-clay-text">
              {t("statement.bannerTitle") || "Xử lý nền an toàn & Không nghẽn mạng"}
            </span>
            <span className="font-nunito text-[11px] text-clay-text-muted leading-tight">
              {t("statement.bannerDesc") ||
                "Hệ thống tạo tệp trong nền và gửi thông báo khi hoàn tất. Đường dẫn tải về có hiệu lực trong 48 giờ."}
            </span>
          </div>
        </Card>

        {/* Target Job from Notification (if not in current page list) */}
        {targetJobId && targetJobQuery.data && !isTargetInList && (
          <div className="flex flex-col gap-2 rounded-clay p-3 bg-clay-primary/5 border border-clay-primary/40 shadow-clay-pressed">
            <div className="flex items-center gap-2 px-1">
              <span className="h-2 w-2 rounded-full bg-clay-primary animate-ping" />
              <h3 className="font-baloo text-xs font-bold text-clay-primary uppercase tracking-wide">
                {t("statement.notificationTargetTitle") || "Sao kê được chọn từ thông báo"}
              </h3>
            </div>
            <StatementJobCard
              job={targetJobQuery.data}
              walletName={targetJobQuery.data.walletId ? walletMap.get(targetJobQuery.data.walletId) : undefined}
              isHighlighted={true}
              onRefresh={() => {
                targetJobQuery.refetch();
                historyQuery.refetch();
              }}
            />
          </div>
        )}

        {/* History List Section */}
        <section aria-labelledby="statement-list-heading" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <h2 id="statement-list-heading" className="clay-title-h2">
                {t("statement.historyTitle") || "Lịch sử yêu cầu xuất sao kê"}
              </h2>
              <p className="clay-caption">
                {t("common.results", { count: totalItems })}
              </p>
            </div>
            {historyQuery.isFetching && !historyQuery.isLoading && (
              <span className="clay-caption animate-pulse">{t("common.updating") || "Đang đồng bộ..."}</span>
            )}
          </div>

          {/* Loading Skeletons */}
          {historyQuery.isLoading && (
            <div className="flex flex-col gap-3" aria-label={t("common.loading")}>
              <StatementSkeleton />
              <StatementSkeleton />
              <StatementSkeleton />
            </div>
          )}

          {/* Error State */}
          {historyQuery.isError && (
            <Card className="flex flex-col items-center gap-3 py-9 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 font-baloo text-2xl font-bold text-clay-expense shadow-clay-pressed">
                !
              </div>
              <div>
                <h3 className="clay-title-h3">{t("statement.loadFailed") || "Không thể tải danh sách sao kê"}</h3>
                <p className="clay-caption mt-1">
                  {getErrorMessage(historyQuery.error, t("common.connectionFailed") || "Vui lòng kiểm tra lại kết nối mạng")}
                </p>
              </div>
              <Button
                variant="secondary"
                className="text-sm font-bold"
                onClick={() => historyQuery.refetch()}
              >
                {t("common.retry")}
              </Button>
            </Card>
          )}

          {/* Empty State */}
          {!historyQuery.isLoading && !historyQuery.isError && items.length === 0 && !targetJobQuery.data && (
            <Card className="flex flex-col items-center gap-4 py-9 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-info/20 shadow-clay-pressed">
                <ReportIcon size={34} />
              </div>
              <div>
                <h3 className="clay-title-h3">{t("statement.emptyTitle") || "Chưa có sao kê nào"}</h3>
                <p className="clay-caption mt-1 max-w-xs">
                  {t("statement.emptyDesc") ||
                    "Bạn chưa tạo yêu cầu xuất sao kê nào. Hãy nhấn nút bên dưới để tạo bản sao kê đầu tiên."}
                </p>
              </div>
              <Button
                className="gap-2 text-sm font-bold"
                onClick={() => setIsModalOpen(true)}
              >
                <PlusIcon size={18} /> {t("statement.createFirstExport") || "Tạo sao kê đầu tiên"}
              </Button>
            </Card>
          )}

          {/* Job Items */}
          {!historyQuery.isLoading &&
            !historyQuery.isError &&
            items.map((job) => (
              <StatementJobCard
                key={job.jobId}
                job={job}
                walletName={job.walletId ? walletMap.get(job.walletId) : undefined}
                isHighlighted={job.jobId === targetJobId}
                onRefresh={() => historyQuery.refetch()}
              />
            ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3 pt-2" aria-label={t("common.pagination")}>
              <Button
                variant="secondary"
                className="px-4 text-sm font-bold"
                disabled={page <= 1 || historyQuery.isFetching}
                onClick={() => setPage((current) => current - 1)}
              >
                {t("common.previous")}
              </Button>
              <span className="rounded-full bg-clay-surface px-4 py-2 font-nunito text-sm font-bold text-clay-text shadow-clay-pressed">
                {t("common.pageOf", { page, total: totalPages })}
              </span>
              <Button
                variant="secondary"
                className="px-4 text-sm font-bold"
                disabled={page >= totalPages || historyQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                {t("common.next")}
              </Button>
            </nav>
          )}
        </section>
      </main>

      {/* Export Statement Modal */}
      <ExportStatementModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          historyQuery.refetch();
        }}
      />
    </Page>
  );
};

export default StatementHistoryPage;
