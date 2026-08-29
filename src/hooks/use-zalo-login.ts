import { useState } from "react";
import { getAccessToken, getPhoneNumber } from "zmp-sdk";
import { useNavigate, useSnackbar } from "zmp-ui";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { getErrorMessage } from "@/lib/error-message";
import { useI18n } from "@/i18n";

interface UseZaloLoginReturn {
  handleZaloLogin: () => Promise<void>;
  isLoading: boolean;
}

export function useZaloLogin(): UseZaloLoginReturn {
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { t } = useI18n();

  const handleZaloLogin = async () => {
    setIsLoading(true);
    try {
      // 1. Lấy Zalo access token (string trực tiếp)
      const accessToken = await getAccessToken();
      if (!accessToken) {
        throw new Error(t("auth.zalo.tokenFailed"));
      }

      // 2. Lấy số điện thoại từ Zalo SDK
      //    `number` là field deprecated nhưng trả về SĐT thực trên Mini App
      //    `token` là flow mới: cần gửi lên server Zalo để đổi lấy SĐT
      const phoneResult = await getPhoneNumber();
      const phoneNumber = phoneResult.number;

      if (!phoneNumber) {
        openSnackbar({
          type: "warning",
          text: t("auth.zalo.phoneDenied"),
        });
        return;
      }

      // 3. Gửi lên backend để xác thực + đăng nhập/tạo tài khoản
      const response = await authService.loginWithZalo({ accessToken, phoneNumber });

      if (response.success && response.data) {
        setAuth(
          response.data.user,
          response.data.accessToken || "",
          response.data.refreshToken || ""
        );
        openSnackbar({
          type: "success",
          text: t("auth.zalo.loginSuccess"),
        });
        navigate("/", { replace: true });
      } else {
        throw new Error(t("auth.zalo.loginFailed"));
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("auth.zalo.loginFailed")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return { handleZaloLogin, isLoading };
}
