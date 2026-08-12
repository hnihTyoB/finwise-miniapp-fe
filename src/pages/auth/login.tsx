import React, { useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authService } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth-store";
import { EyeIcon, EyeOffIcon, IconGradients } from "@/components/ui/icons";
import { getErrorMessage } from "@/lib/error-message";

const REMEMBERED_EMAIL_KEY = "finwise.rememberedEmail";

const getRememberedEmail = (): string => {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
  } catch {
    return "";
  }
};

const updateRememberedEmail = (email: string, shouldRemember: boolean): void => {
  try {
    if (shouldRemember) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }
  } catch {
    // Storage can be unavailable in restricted webviews; login should still succeed.
  }
};

const loginSchema = z.object({
  email: z.string().min(1, "Email không được để trống").email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu phải từ 8 ký tự trở lên"),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isLoading, setIsLoading] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [rememberedEmail] = useState(getRememberedEmail);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail,
      password: "",
      rememberMe: Boolean(rememberedEmail),
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      const response = await authService.login({
        email: values.email,
        password: values.password,
      });
      if (response.success && response.data) {
        updateRememberedEmail(values.email, values.rememberMe);
        setAuth(response.data.user, "", "");
        openSnackbar({
          type: "success",
          text: "Đăng nhập thành công! 🎉",
        });
        navigate("/", { replace: true });
      } else {
        openSnackbar({
          type: "error",
          text: response.message || "Đăng nhập thất bại",
        });
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, "Đăng nhập thất bại, vui lòng kiểm tra lại thông tin."),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col justify-center py-12">
      <Header title="Đăng Nhập" showBackIcon={false} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-6 px-2">
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">Chào Mừng!</h1>
          <p className="clay-caption">Đăng nhập tài khoản FinWise của bạn để bắt đầu</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label="Email"
              placeholder="user@gmail.com"
              type="email"
              autoComplete="email"
              error={errors.email?.message}
              {...register("email")}
              disabled={isLoading}
            />

            <Input
              label="Mật khẩu"
              placeholder="••••••••"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
              disabled={isLoading}
              endAdornment={
                <button
                  type="button"
                  aria-label={isPasswordVisible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  aria-pressed={isPasswordVisible}
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  disabled={isLoading}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              }
            />

            <div className="flex items-center justify-between gap-3 px-1">
              <label className="flex cursor-pointer items-center gap-2 font-nunito text-xs font-semibold text-clay-text-muted">
                <input
                  type="checkbox"
                  {...register("rememberMe")}
                  disabled={isLoading}
                  className="h-4 w-4 cursor-pointer rounded border-clay-text-muted accent-clay-primary transition-all duration-200 ease-in-out focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <span>Ghi nhớ email</span>
              </label>
              <span
                onClick={() => navigate("/forgot-password")}
                className="font-nunito text-xs text-clay-primary font-semibold hover:underline cursor-pointer"
              >
                Quên mật khẩu?
              </span>
            </div>

            <Button variant="primary" type="submit" fullWidth disabled={isLoading}>
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border-2 border-clay-on-primary border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang đăng nhập...</span>
                </div>
              ) : (
                "Đăng Nhập"
              )}
            </Button>
          </form>
        </Card>

        <div className="text-center text-sm font-nunito text-clay-text-muted">
          Chưa có tài khoản?{" "}
          <span
            onClick={() => navigate("/register")}
            className="text-clay-primary font-bold hover:underline cursor-pointer"
          >
            Đăng ký ngay
          </span>
        </div>
      </div>
    </Page>
  );
};

export default LoginPage;
