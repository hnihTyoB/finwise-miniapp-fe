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
import { IconGradients } from "@/components/ui/icons";

const loginSchema = z.object({
  email: z.string().min(1, "Email không được để trống").email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu phải từ 8 ký tự trở lên"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const setAuth = useAuthStore((state) => state.setAuth);
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setIsLoading(true);
    try {
      const response = await authService.login(values);
      if (response.success && response.data) {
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
    } catch (error: any) {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Đăng nhập thất bại, vui lòng kiểm tra lại thông tin.",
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
              error={errors.email?.message}
              {...register("email")}
              disabled={isLoading}
            />

            <Input
              label="Mật khẩu"
              placeholder="••••••••"
              type="password"
              error={errors.password?.message}
              {...register("password")}
              disabled={isLoading}
            />

            <div className="text-right">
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
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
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
