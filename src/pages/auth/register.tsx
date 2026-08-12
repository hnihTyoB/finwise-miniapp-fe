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

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Họ và tên phải từ 2 ký tự trở lên"),
    email: z
      .string()
      .min(1, "Email không được để trống")
      .email("Email không hợp lệ")
      .refine((val) => val.endsWith("@gmail.com"), {
        message: "Chỉ chấp nhận địa chỉ email @gmail.com",
      }),
    password: z
      .string()
      .min(8, "Mật khẩu phải từ 8 ký tự trở lên")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số"
      ),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setIsLoading(true);
    try {
      const response = await authService.register({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });

      if (response.success) {
        openSnackbar({
          type: "success",
          text: "Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt.",
        });
        setIsRegistered(true);
      } else {
        openSnackbar({
          type: "error",
          text: response.message || "Đăng ký thất bại",
        });
      }
    } catch (error: any) {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Đăng ký thất bại, vui lòng thử lại.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col justify-center py-12">
      <Header title="Đăng Ký" showBackIcon={true} onBackClick={() => navigate("/login")} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-6 px-2">
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">Tạo Tài Khoản</h1>
          <p className="clay-caption">Khởi đầu hành trình quản lý tài chính thông minh</p>
        </div>

        {isRegistered ? (
          <Card className="text-center space-y-4">
            <div className="w-16 h-16 bg-clay-income/20 text-clay-income rounded-full flex items-center justify-center mx-auto shadow-clay-raised border border-clay-highlight">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 19v-8.93a2 2 0 01.89-1.664l8-4.666a2 2 0 012.22 0l8 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-2.25-1.5a2 2 0 00-2.5 0l-2.25 1.5" />
              </svg>
            </div>
            <h3 className="clay-title-h3 text-clay-primary">Kiểm tra Email của bạn</h3>
            <p className="clay-body text-sm">
              Chúng tôi đã gửi một liên kết kích hoạt đến email của bạn. Vui lòng nhấp vào liên kết để kích hoạt tài khoản trước khi đăng nhập.
            </p>
            <Button variant="primary" fullWidth onClick={() => navigate("/login")}>
              Quay lại Đăng Nhập
            </Button>
          </Card>
        ) : (
          <>
            <Card>
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <Input
                  label="Họ và tên"
                  placeholder="Nguyễn Văn A"
                  type="text"
                  error={errors.fullName?.message}
                  {...register("fullName")}
                  disabled={isLoading}
                />

                <Input
                  label="Email (chỉ nhận @gmail.com)"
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

                <Input
                  label="Xác nhận mật khẩu"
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
                      <span>Đang đăng ký...</span>
                    </div>
                  ) : (
                    "Đăng Ký"
                  )}
                </Button>
              </form>
            </Card>

            <div className="text-center text-sm font-nunito text-clay-text-muted">
              Đã có tài khoản?{" "}
              <span
                onClick={() => navigate("/login")}
                className="text-clay-primary font-bold hover:underline cursor-pointer"
              >
                Đăng nhập
              </span>
            </div>
          </>
        )}
      </div>
    </Page>
  );
};

export default RegisterPage;
