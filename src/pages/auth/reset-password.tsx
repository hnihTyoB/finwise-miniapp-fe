import React, { useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authService } from "@/services/auth.service";
import { IconGradients } from "@/components/ui/icons";

const resetPasswordSchema = z
  .object({
    token: z.string().uuid("Mã khôi phục không hợp lệ (phải ở định dạng UUID)"),
    newPassword: z
      .string()
      .min(8, "Mật khẩu phải từ 8 ký tự trở lên")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số"
      ),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setIsLoading(true);
    try {
      const response = await authService.resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      });

      if (response.success) {
        openSnackbar({
          type: "success",
          text: "Đặt lại mật khẩu thành công! Bạn có thể đăng nhập ngay.",
        });
        navigate("/login", { replace: true });
      } else {
        openSnackbar({
          type: "error",
          text: response.message || "Đặt lại mật khẩu thất bại",
        });
      }
    } catch (error: any) {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Mã token không hợp lệ hoặc đã hết hạn.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col justify-center py-12">
      <Header title="Đặt Lại Mật Khẩu" showBackIcon={true} onBackClick={() => navigate("/login")} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-6 px-2">
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">Đặt Lại Mật Khẩu</h1>
          <p className="clay-caption">Nhập mã đặt lại nhận được trong email và mật khẩu mới của bạn</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label="Mã khôi phục (Token UUID)"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              type="text"
              error={errors.token?.message}
              {...register("token")}
              disabled={isLoading}
            />

            <Input
              label="Mật khẩu mới"
              placeholder="••••••••"
              type="password"
              error={errors.newPassword?.message}
              {...register("newPassword")}
              disabled={isLoading}
            />

            <Input
              label="Xác nhận mật khẩu mới"
              placeholder="••••••••"
              type="password"
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
              disabled={isLoading}
            />

            <Button variant="primary" type="submit" fullWidth disabled={isLoading}>
              {isLoading ? (
                <div className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-clay-on-primary border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang xử lý...</span>
                </div>
              ) : (
                "Xác Nhận Đổi Mật Khẩu"
              )}
            </Button>
          </form>
        </Card>

        <div className="text-center text-sm font-nunito text-clay-text-muted">
          Quay lại{" "}
          <span
            onClick={() => navigate("/login")}
            className="text-clay-primary font-bold hover:underline cursor-pointer"
          >
            Đăng nhập
          </span>
        </div>
      </div>
    </Page>
  );
};

export default ResetPasswordPage;
