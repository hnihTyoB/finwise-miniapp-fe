import React, { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { CheckIcon } from "@/components/ui/icons";
import { useAccountStore } from "@/stores/account-store";
import { useI18n } from "@/i18n";
import { useNavigate, useSnackbar } from "zmp-ui";

export const SavedAccountsCard: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t } = useI18n();

  const savedAccounts = useAccountStore((state) => state.savedAccounts);
  const isSwitching = useAccountStore((state) => state.isSwitching);
  const switchAccount = useAccountStore((state) => state.switchAccount);
  const removeSavedAccount = useAccountStore((state) => state.removeSavedAccount);

  const [accountToRemove, setAccountToRemove] = useState<string | null>(null);

  const handleSelectAccount = async (id: string, isCurrent: boolean, isExpired?: boolean) => {
    if (isCurrent || isSwitching) return;

    if (isExpired) {
      openSnackbar({
        type: "warning",
        text: t("auth.switcher.expiredPrompt") !== "auth.switcher.expiredPrompt"
          ? t("auth.switcher.expiredPrompt")
          : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      });
      navigate("/login");
      return;
    }

    const result = await switchAccount(id);
    if (result.success) {
      openSnackbar({
        type: "success",
        text: t("auth.switcher.switchSuccess") !== "auth.switcher.switchSuccess"
          ? t("auth.switcher.switchSuccess")
          : "Đã chuyển đổi tài khoản thành công!",
      });
    } else if (result.error === "EXPIRED") {
      openSnackbar({
        type: "warning",
        text: t("auth.switcher.expiredPrompt") !== "auth.switcher.expiredPrompt"
          ? t("auth.switcher.expiredPrompt")
          : "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      });
      navigate("/login");
    } else {
      openSnackbar({
        type: "error",
        text: t("auth.switcher.switchFailed") !== "auth.switcher.switchFailed"
          ? t("auth.switcher.switchFailed")
          : "Không thể chuyển tài khoản, vui lòng thử lại.",
      });
    }
  };

  const handleConfirmRemove = () => {
    if (accountToRemove) {
      removeSavedAccount(accountToRemove);
      setAccountToRemove(null);
      openSnackbar({
        type: "info",
        text: t("auth.switcher.removedSuccess") !== "auth.switcher.removedSuccess"
          ? t("auth.switcher.removedSuccess")
          : "Đã xóa tài khoản khỏi thiết bị.",
      });
    }
  };

  return (
    <Card className="p-4 sm:p-5 flex flex-col gap-4 shadow-clay-card border border-clay-highlight/50">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-clay-text/10">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-clay-md bg-clay-primary/15 text-clay-primary">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <h3 className="font-baloo font-bold text-sm sm:text-base text-clay-text">
              {t("auth.switcher.cardTitle") !== "auth.switcher.cardTitle"
                ? t("auth.switcher.cardTitle")
                : "Tài khoản trên thiết bị"}
            </h3>
            <span className="font-nunito text-[11px] text-clay-text-muted">
              {savedAccounts.length} / 5{" "}
              {t("auth.switcher.accountCount") !== "auth.switcher.accountCount"
                ? t("auth.switcher.accountCount")
                : "tài khoản đã lưu"}
            </span>
          </div>
        </div>

        <Button
          variant="secondary"
          className="text-xs px-2.5 py-1 !h-8 gap-1 font-semibold"
          onClick={() => navigate("/login?mode=add-account")}
          disabled={isSwitching}
        >
          <span className="text-sm leading-none">+</span>
          <span>
            {t("auth.switcher.addAccount") !== "auth.switcher.addAccount"
              ? t("auth.switcher.addAccount")
              : "Thêm"}
          </span>
        </Button>
      </div>

      {/* Account List */}
      <div className="flex flex-col gap-2.5">
        {savedAccounts.map((account) => {
          const isCurrent = account.isCurrent;
          const isExpired = account.isExpired;

          return (
            <div
              key={account.id}
              onClick={() => handleSelectAccount(account.id, isCurrent, isExpired)}
              className={`
                group relative flex items-center justify-between p-3 rounded-clay-lg transition-all duration-200 select-none
                ${
                  isCurrent
                    ? "bg-clay-primary/10 border-2 border-clay-primary/40 shadow-clay-card"
                    : "bg-clay-surface border border-clay-highlight/60 shadow-clay-raised hover:-translate-y-0.5 hover:shadow-clay-hover cursor-pointer"
                }
                ${isSwitching ? "opacity-60 pointer-events-none" : ""}
              `}
            >
              <div className="flex items-center gap-3 min-w-0 pr-2">
                <Avatar
                  size="sm"
                  src={account.avatarUrl || undefined}
                  alt={account.fullName || t("common.user")}
                  positionX={account.avatarPositionX}
                  positionY={account.avatarPositionY}
                  className={isCurrent ? "border-clay-primary" : ""}
                />
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-baloo font-bold text-xs sm:text-sm text-clay-text truncate max-w-[130px] sm:max-w-[180px]">
                      {account.fullName || t("common.user")}
                    </span>
                    {isCurrent ? (
                      <span className="inline-flex items-center gap-0.5 bg-clay-income/25 text-clay-income text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-clay-income/20">
                        <CheckIcon size={11} />
                        {t("auth.switcher.activeBadge") !== "auth.switcher.activeBadge"
                          ? t("auth.switcher.activeBadge")
                          : "Đang dùng"}
                      </span>
                    ) : isExpired ? (
                      <span className="inline-flex items-center bg-clay-warning/25 text-clay-warning text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-clay-warning/20">
                        {t("auth.switcher.expiredBadge") !== "auth.switcher.expiredBadge"
                          ? t("auth.switcher.expiredBadge")
                          : "Hết hạn"}
                      </span>
                    ) : (
                      <span className="inline-flex items-center bg-clay-primary/20 text-clay-primary text-[10px] font-bold px-1.5 py-0.2 rounded-full border border-clay-primary/20">
                        {t("auth.switcher.switchBadge") !== "auth.switcher.switchBadge"
                          ? t("auth.switcher.switchBadge")
                          : "Chạm để chuyển"}
                      </span>
                    )}
                  </div>
                  <span className="font-nunito text-[11px] text-clay-text-muted truncate max-w-[160px] sm:max-w-[220px]">
                    {account.email || account.phoneNumber || ""}
                  </span>
                </div>
              </div>

              {/* Action */}
              <div className="flex items-center gap-1 shrink-0">
                {!isCurrent && (
                  <button
                    type="button"
                    title={
                      t("auth.switcher.removeTitle") !== "auth.switcher.removeTitle"
                        ? t("auth.switcher.removeTitle")
                        : "Xóa khỏi máy"
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      setAccountToRemove(account.id);
                    }}
                    className="p-1.5 rounded-full text-clay-text-muted hover:text-clay-expense hover:bg-clay-expense/10 transition-colors focus:outline-none"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {savedAccounts.length === 0 && (
          <p className="font-nunito text-xs text-clay-text-muted text-center py-3">
            {t("auth.switcher.noSavedAccounts") !== "auth.switcher.noSavedAccounts"
              ? t("auth.switcher.noSavedAccounts")
              : "Chưa có tài khoản nào được lưu trên thiết bị này."}
          </p>
        )}
      </div>

      {/* Inline Confirmation for removing an account */}
      {accountToRemove && (
        <div className="rounded-clay-lg bg-clay-expense/10 border border-clay-expense/30 p-3 flex flex-col gap-2 animate-fadeIn">
          <p className="font-nunito text-xs text-clay-text leading-relaxed">
            {t("auth.switcher.removeConfirmPrompt") !== "auth.switcher.removeConfirmPrompt"
              ? t("auth.switcher.removeConfirmPrompt")
              : "Bạn có chắc chắn muốn xóa tài khoản này khỏi thiết bị? Bạn sẽ cần nhập lại mật khẩu nếu muốn đăng nhập lại."}
          </p>
          <div className="flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              className="text-xs px-2.5 py-1 !h-7"
              onClick={() => setAccountToRemove(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button
              variant="primary"
              className="text-xs px-2.5 py-1 !h-7 bg-clay-expense text-white hover:bg-clay-expense-dark"
              onClick={handleConfirmRemove}
            >
              {t("common.delete")}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};
