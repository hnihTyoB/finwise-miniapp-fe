import { useCallback, useState } from "react";
import { useNavigate, useSnackbar } from "zmp-ui";
import { useI18n } from "@/i18n";
import { useAuthStore } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import { queryClient } from "@/lib/query-client";

export const useLogout = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { t } = useI18n();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const logout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      const { isGuest, clearAuth } = useAuthStore.getState();

      if (isGuest) {
        clearAuth();
        openSnackbar({
          type: "success",
          text: t("profile.logoutSuccess"),
        });
        navigate("/login", { replace: true });
        return;
      }

      const switchedToNext = await useAccountStore.getState().logoutCurrentAccount();
      if (switchedToNext) {
        openSnackbar({
          type: "success",
          text:
            t("auth.switcher.logoutAndSwitched") !== "auth.switcher.logoutAndSwitched"
              ? t("auth.switcher.logoutAndSwitched")
              : "Đã đăng xuất tài khoản này và chuyển sang tài khoản tiếp theo.",
        });
        navigate("/", { replace: true });
        return;
      }

      openSnackbar({
        type: "success",
        text: t("profile.logoutSuccess"),
      });
      queryClient.clear();
      navigate("/login", { replace: true });
    } catch {
      useAuthStore.getState().clearAuth();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, navigate, openSnackbar, t]);

  return { logout, isLoggingOut };
};
