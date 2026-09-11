import { useState } from "react";
import { authorize, getAccessToken, getPhoneNumber, getUserInfo, getUserID } from "zmp-sdk";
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

      // 2. Lấy ID và thông tin người dùng từ client SDK
      let zaloId: string | undefined;
      let name: string | undefined;
      let avatar: string | undefined;

      try {
        const id = await getUserID();
        if (id) zaloId = id;
      } catch (idErr) {
        console.warn("getUserID error:", idErr);
      }

      try {
        const authResult = await authorize({ scopes: ["scope.userInfo"] });
        console.log("[ZaloLogin] authorize result:", authResult);
      } catch (authErr) {
        console.warn("[ZaloLogin] authorize scope.userInfo error or dismissed:", authErr);
      }

      try {
        const infoResult: any = await getUserInfo({ autoRequestPermission: true });
        console.log("[ZaloLogin] getUserInfo raw result:", infoResult);
        const userObj = infoResult?.userInfo || infoResult;
        if (userObj) {
          if (userObj.id) zaloId = userObj.id;
          if (userObj.name) name = userObj.name;
          if (userObj.avatar) avatar = userObj.avatar;
        }
        console.log("[ZaloLogin] resolved user profile:", { zaloId, name, avatar });
      } catch (infoErr: any) {
        console.warn("[ZaloLogin] getUserInfo error:", infoErr);
      }

      // 3. Lấy số điện thoại từ Zalo SDK (lấy mã token bảo mật 2 phút để backend giải mã)
      let phoneToken: string | undefined;
      let phoneNumber: string | undefined;

      try {
        const phoneResult = await getPhoneNumber();
        phoneToken = phoneResult.token;
        phoneNumber = phoneResult.number;
      } catch (phoneErr) {
        console.warn("getPhoneNumber error:", phoneErr);
      }

      if (!phoneToken && !phoneNumber) {
        openSnackbar({
          type: "warning",
          text: t("auth.zalo.phoneDenied"),
        });
        return;
      }

      // 4. Gửi lên backend để xác thực + giải mã SĐT + đăng nhập/tạo tài khoản
      const response = await authService.loginWithZalo({
        accessToken,
        phoneToken,
        phoneNumber,
        zaloId,
        name,
        avatar,
      });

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
