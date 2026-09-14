import React, { useMemo, useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authService } from "@/services/auth.service";
import { IconGradients, EyeIcon, EyeOffIcon } from "@/components/ui/icons";
import { Logo } from "@/components/logo";
import { TranslationFunction, useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";

const createRegisterSchema = (t: TranslationFunction) => z
  .object({
    fullName: z.string().min(2, t("validation.fullNameMin")),
    email: z
      .string()
      .min(1, t("validation.emailRequired"))
      .email(t("validation.emailInvalid"))
      .refine((val) => val.endsWith("@gmail.com"), {
        message: t("validation.gmailOnly"),
      }),
    password: z
      .string()
      .min(8, t("validation.passwordMin"))
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        t("validation.passwordStrength")
      ),
    confirmPassword: z.string().min(1, t("validation.confirmPassword")),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t("validation.passwordMismatch"),
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<ReturnType<typeof createRegisterSchema>>;

const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);
  const { t } = useI18n();
  const registerSchema = useMemo(() => createRegisterSchema(t), [t]);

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
          text: t("auth.register.success"),
        });
        setIsRegistered(true);
      } else {
        openSnackbar({
          type: "error",
          text: t("auth.register.failed"),
        });
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("auth.register.failedDetail")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header title={t("auth.register.header")} showBackIcon={true} onBackClick={() => navigate("/login")} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-6 pt-2">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo size={64} alt="FinWise" />
          <div className="space-y-1">
            <h1 className="clay-title-h1 text-clay-primary text-2xl sm:text-3xl">{t("auth.register.title")}</h1>
            <p className="clay-caption text-xs sm:text-sm whitespace-nowrap overflow-hidden text-ellipsis">{t("auth.register.subtitle")}</p>
          </div>
        </div>

        {isRegistered ? (
          <Card className="text-center space-y-4">
            <div className="w-16 h-16 bg-clay-income/20 text-clay-income rounded-full flex items-center justify-center mx-auto shadow-clay-raised border border-clay-highlight">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 19v-8.93a2 2 0 01.89-1.664l8-4.666a2 2 0 012.22 0l8 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-2.25-1.5a2 2 0 00-2.5 0l-2.25 1.5" />
              </svg>
            </div>
            <h3 className="clay-title-h3 text-clay-primary">{t("auth.register.checkEmail")}</h3>
            <p className="clay-body text-sm">
              {t("auth.register.checkEmailDescription")}
            </p>
            <Button variant="primary" fullWidth onClick={() => navigate("/login")}>
              {t("auth.register.backToLogin")}
            </Button>
          </Card>
        ) : (
          <>
            <Card>
              <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                <Input
                  id="register-fullname-input"
                  label={t("auth.register.fullName")}
                  placeholder={t("auth.register.fullNamePlaceholder")}
                  type="text"
                  autoComplete="name"
                  error={errors.fullName?.message}
                  {...register("fullName")}
                  disabled={isLoading}
                />

                <Input
                  id="register-email-input"
                  label={t("auth.register.gmailLabel")}
                  placeholder="user@gmail.com"
                  type="email"
                  autoComplete="email"
                  error={errors.email?.message}
                  {...register("email")}
                  disabled={isLoading}
                />

                <Input
                  id="register-password-input"
                  label={t("auth.password")}
                  placeholder="••••••••"
                  type={isPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  error={errors.password?.message}
                  {...register("password")}
                  disabled={isLoading}
                  endAdornment={
                    <button
                      type="button"
                      aria-label={t(
                        isPasswordVisible
                          ? "auth.register.hidePassword"
                          : "auth.register.showPassword"
                      )}
                      aria-pressed={isPasswordVisible}
                      onClick={() => setIsPasswordVisible((visible) => !visible)}
                      disabled={isLoading}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  }
                />

                <Input
                  id="register-confirm-password-input"
                  label={t("auth.register.confirmPassword")}
                  placeholder="••••••••"
                  type={isConfirmPasswordVisible ? "text" : "password"}
                  autoComplete="new-password"
                  error={errors.confirmPassword?.message}
                  {...register("confirmPassword")}
                  disabled={isLoading}
                  endAdornment={
                    <button
                      type="button"
                      aria-label={t(
                        isConfirmPasswordVisible
                          ? "auth.register.hideConfirmPassword"
                          : "auth.register.showConfirmPassword"
                      )}
                      aria-pressed={isConfirmPasswordVisible}
                      onClick={() => setIsConfirmPasswordVisible((visible) => !visible)}
                      disabled={isLoading}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isConfirmPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  }
                />

                <Button id="btn-register-submit" variant="primary" type="submit" fullWidth disabled={isLoading}>
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 border-2 border-clay-on-primary border-t-transparent rounded-full animate-spin"></div>
                      <span>{t("auth.register.submitting")}</span>
                    </div>
                  ) : (
                    t("auth.register.submit")
                  )}
                </Button>
              </form>
            </Card>

            <div className="text-center text-sm font-nunito text-clay-text-muted">
              {t("auth.register.hasAccount")}{" "}
              <span
                onClick={() => navigate("/login")}
                className="text-clay-primary font-bold hover:underline cursor-pointer"
              >
                {t("auth.register.login")}
              </span>
            </div>
          </>
        )}
      </div>
    </Page>
  );
};

export default RegisterPage;
