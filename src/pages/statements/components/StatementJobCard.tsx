import React, { useState } from "react";
import { useSnackbar } from "zmp-ui";
import { Badge, BadgeType } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ClockIcon, DownloadIcon, LockIcon } from "@/components/ui/icons";
import { useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";
import { downloadStatementFile, getStatementFileName } from "@/lib/file-download";
import { statementService } from "@/services/statement.service";
import { StatementJobItem } from "@/types/statement";

interface StatementJobCardProps {
  job: StatementJobItem;
  walletName?: string;
  onRefresh?: () => void;
  isHighlighted?: boolean;
}

export const StatementJobCard: React.FC<StatementJobCardProps> = ({
  job,
  walletName,
  isHighlighted = false,
}) => {
  const { formatDate, formatNumber, t } = useI18n();
  const { openSnackbar } = useSnackbar();
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      const filename = getStatementFileName(job.jobId, job.format);
      const directUrl = statementService.getDirectDownloadUrl(job.jobId, job.downloadUrl);
      // viewerUrl: proxy URL with filename+extension in path and inline=true for Zalo openDocument (PDF)
      const viewerUrl = statementService.getDocumentViewerUrl(job.jobId, filename);
      // downloadUrl: proxy URL with filename in path and attachment disposition (no inline) for downloadFile
      const downloadUrl = statementService.getProxyDownloadUrl(job.jobId, filename);

      // Download binary blob with auth token via backend proxy (no CORS issues)
      const blob = await statementService.downloadStatement(job.jobId);

      const result = await downloadStatementFile({
        blob,
        filename,
        format: job.format,
        directUrl,
        viewerUrl,
        downloadUrl,
      });

      if (result.success && result.message) {
        openSnackbar({
          type: "success",
          text: result.message,
        });
      } else if (!result.success && !result.aborted) {
        openSnackbar({
          type: "error",
          text: result.message || t("statement.downloadFailed") || "Tải sao kê thất bại",
        });
      }
    } catch (err) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(err, t("statement.downloadFailed") || "Tải sao kê thất bại"),
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const getFormatBadge = (format: string) => {
    switch (format) {
      case "XLSX":
        return <Badge type="income">Excel (.xlsx)</Badge>;
      case "PDF":
        return <Badge type="expense">PDF</Badge>;
      case "CSV":
        return <Badge type="warning">CSV</Badge>;
      default:
        return <Badge type="primary">{format}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge type="warning">{t("statement.statusPending") || "Đang chờ"}</Badge>;
      case "PROCESSING":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-clay-primary/20 px-3 py-1 font-nunito text-xs font-bold text-clay-primary shadow-clay-pressed">
            <span className="h-2 w-2 animate-ping rounded-full bg-clay-primary" />
            {t("statement.statusProcessing") || "Đang tạo file..."}
          </span>
        );
      case "COMPLETED":
        return <Badge type="income">{t("statement.statusCompleted") || "Đã sẵn sàng"}</Badge>;
      case "FAILED":
        return <Badge type="expense">{t("statement.statusFailed") || "Thất bại"}</Badge>;
      default:
        return <Badge type="info">{status}</Badge>;
    }
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return null;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Card
      hoverable
      className={`flex flex-col gap-4 p-5 transition-all duration-200 ${
        isHighlighted
          ? "!border-clay-primary/70 ring-2 ring-clay-primary/60 !bg-clay-primary/5 shadow-clay-raised"
          : ""
      }`}
    >
      {/* Top row: Format & Security info + Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {getFormatBadge(job.format)}
          {isHighlighted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-clay-primary px-2.5 py-0.5 font-nunito text-[11px] font-bold text-clay-on-primary shadow-clay-raised">
              {t("statement.selectedJob") || "Sao kê từ thông báo"}
            </span>
          )}
          {job.isPasswordProtected && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-clay-bg px-2.5 py-1 font-nunito text-xs font-bold text-clay-text-muted shadow-clay-pressed"
              title={job.passwordHint ? `${t("statement.passwordHint")}: ${job.passwordHint}` : t("statement.protectWithPassword")}
            >
              <LockIcon size={13} className="text-clay-warning" />
              <span>{job.passwordHint ? job.passwordHint : t("statement.protectWithPassword")}</span>
            </span>
          )}
        </div>
        <div>{getStatusBadge(job.status)}</div>
      </div>

      {/* Metric Tiles Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {/* Period */}
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("statement.period")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-text" title={`${job.dateFrom} → ${job.dateTo}`}>
            {formatDate(job.dateFrom, { day: "2-digit", month: "2-digit" })} – {formatDate(job.dateTo, { day: "2-digit", month: "2-digit" })}
          </p>
        </div>

        {/* Wallet */}
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("statement.wallet")}</p>
          <p className="mt-1 truncate font-baloo text-sm font-bold text-clay-text" title={walletName || (job.walletId ? t("statement.selectedWallet") : t("statement.allWallets"))}>
            {walletName || (job.walletId ? t("statement.selectedWallet") : t("statement.allWallets"))}
          </p>
        </div>

        {/* Transaction Count */}
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("statement.recordCount")}</p>
          <p className="mt-1 font-baloo text-sm font-bold text-clay-text">
            {job.recordCount !== null ? formatNumber(job.recordCount) : "—"}
          </p>
        </div>

        {/* File Size */}
        <div className="rounded-clay-sm bg-clay-bg p-2.5 shadow-clay-pressed">
          <p className="font-nunito text-[11px] font-bold text-clay-text-muted">{t("statement.fileSize")}</p>
          <p className="mt-1 font-baloo text-sm font-bold text-clay-text">
            {formatFileSize(job.fileSize) || "—"}
          </p>
        </div>
      </div>

      {/* Bottom Footer Action & Timestamps */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-clay-text-muted/10 pt-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 text-clay-text-muted">
          <span className="font-nunito text-xs">
            {formatDate(job.createdAt, {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
          {job.status === "COMPLETED" && (
            <span className="inline-flex items-center gap-1 font-nunito text-[11px] text-clay-text-muted">
              <ClockIcon size={13} className="text-clay-warning shrink-0" />
              {t("statement.expiresIn48h")}
            </span>
          )}
        </div>

        {job.status === "COMPLETED" && (
          <div className="ml-auto flex items-center justify-end">
            <Button
              variant="primary"
              shape="pill"
              className="gap-1.5 px-4 py-1.5 text-xs font-bold"
              onClick={handleDownload}
              disabled={isDownloading}
            >
              <DownloadIcon size={15} />
              {isDownloading ? t("common.loading") : (t("statement.downloadFile") || "Tải xuống")}
            </Button>
          </div>
        )}

        {job.status === "PROCESSING" && (
          <p className="font-nunito text-xs font-semibold text-clay-primary animate-pulse">
            {t("statement.processingNotice")}
          </p>
        )}

        {job.status === "FAILED" && (
          <p className="font-nunito text-xs font-semibold text-clay-expense">
            {t("statement.failedNotice")}
          </p>
        )}
      </div>
    </Card>
  );
};
