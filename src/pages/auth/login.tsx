import React, { useMemo, useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  IconGradients,
  WalletIcon,
  EyeIcon,
  EyeOffIcon,
} from "@/components/ui/icons";
import { useZaloLogin } from "@/hooks/use-zalo-login";
import { useAuthStore } from "@/stores/auth-store";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/lib/error-message";
import { TranslationFunction, useI18n } from "@/i18n";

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

const createLoginSchema = (t: TranslationFunction) =>
  z.object({
    email: z.string().min(1, t("validation.emailRequired")),
    password: z.string().min(1, t("validation.currentPasswordRequired")),
    rememberMe: z.boolean().optional(),
  });

type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { handleZaloLogin, isLoading: isZaloLoading } = useZaloLogin();
  const { t } = useI18n();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [rememberedEmail] = useState(getRememberedEmail);
  const loginSchema = useMemo(() => createLoginSchema(t), [t]);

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
    setIsSubmitting(true);
    try {
      const response = await authService.login({
        email: values.email,
        password: values.password,
      });

      if (response.success && response.data) {
        updateRememberedEmail(values.email, Boolean(values.rememberMe));
        setAuth(
          response.data.user,
          response.data.accessToken || "",
          response.data.refreshToken || ""
        );
        openSnackbar({
          type: "success",
          text: t("auth.login.success"),
        });
        navigate("/", { replace: true });
      } else {
        openSnackbar({
          type: "error",
          text: t("auth.login.failed"),
        });
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("auth.login.failedDetail")),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBusy = isSubmitting || isZaloLoading;

  return (
    <Page className="page flex flex-col justify-start py-6 px-4">
      <Header title={t("auth.login.header")} showBackIcon={false} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-5 pt-1">
        {/* Top: Branding */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-clay-lg bg-clay-primary text-clay-on-primary shadow-clay-hover border border-clay-highlight/30">
            <WalletIcon size={34} />
          </div>
          <div className="space-y-1">
            <h1 className="clay-title-h1 text-clay-primary">FinWise</h1>
            <p className="clay-caption">{t("auth.login.subtitle")}</p>
          </div>
        </div>

        {/* Card: Login Form */}
        <Card className="p-5 flex flex-col gap-4 shadow-clay-raised">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              id="login-email-input"
              label={t("auth.login.account") || t("auth.email")}
              placeholder={t("auth.login.accountPlaceholder") || "user@gmail.com"}
              type="text"
              autoComplete="username email"
              error={errors.email?.message}
              {...register("email")}
              disabled={isBusy}
            />

            <Input
              id="login-password-input"
              label={t("auth.password")}
              placeholder="••••••••"
              type={isPasswordVisible ? "text" : "password"}
              autoComplete="current-password"
              error={errors.password?.message}
              {...register("password")}
              disabled={isBusy}
              endAdornment={
                <button
                  type="button"
                  aria-label={t(
                    isPasswordVisible
                      ? "auth.login.hidePassword"
                      : "auth.login.showPassword"
                  )}
                  aria-pressed={isPasswordVisible}
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  disabled={isBusy}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              }
            />

            <div className="flex items-center justify-between gap-3 px-1">
              <label className="flex cursor-pointer items-center gap-2 font-nunito text-xs font-semibold text-clay-text-muted select-none">
                <input
                  type="checkbox"
                  {...register("rememberMe")}
                  disabled={isBusy}
                  className="h-4 w-4 cursor-pointer rounded border-clay-text-muted accent-clay-primary transition-all duration-200 ease-in-out focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
                />
                <span>{t("auth.login.rememberEmail")}</span>
              </label>
              <span
                onClick={() => navigate("/forgot-password")}
                className="font-nunito text-xs text-clay-primary font-semibold hover:underline cursor-pointer select-none"
              >
                {t("auth.login.forgotPassword")}
              </span>
            </div>

            <Button
              id="btn-login-submit"
              variant="primary"
              type="submit"
              fullWidth
              disabled={isBusy}
              className="mt-1"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 border-2 border-clay-on-primary border-t-transparent rounded-full animate-spin"></div>
                  <span>{t("auth.login.submitting")}</span>
                </div>
              ) : (
                t("auth.login.submit")
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-1 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-clay-highlight/50" />
            </div>
            <div className="relative bg-clay-surface px-3 font-nunito text-xs font-semibold text-clay-text-muted uppercase tracking-wider">
              {t("auth.login.or") || "Hoặc"}
            </div>
          </div>

          {/* Zalo 1-Click Login Button */}
          <button
            id="btn-zalo-login"
            type="button"
            onClick={handleZaloLogin}
            disabled={isBusy}
            className="relative flex w-full items-center justify-center gap-2.5 rounded-clay bg-[#0068FF] px-4 py-3 font-nunito text-sm font-bold text-white shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-70 select-none"
          >
            {isZaloLoading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>{t("auth.zalo.loggingIn")}</span>
              </>
            ) : (
              <>
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <rect width="24" height="24" rx="6" fill="white" />
                  <text
                    x="12"
                    y="12"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="14"
                    fontWeight="900"
                    fontFamily="Nunito, system-ui, sans-serif"
                    fill="#0068FF"
                  >
                    Z
                  </text>
                </svg>
                <span>{t("auth.zalo.loginButton")}</span>
              </>
            )}
          </button>
        </Card>

        {/* Bottom: Link to Register */}
        <div className="text-center text-sm font-nunito text-clay-text-muted">
          {t("auth.login.noAccount")}{" "}
          <span
            onClick={() => navigate("/register")}
            className="text-clay-primary font-bold hover:underline cursor-pointer select-none"
          >
            {t("auth.login.registerNow")}
          </span>
        </div>

        {/* Terms note */}
        <p className="text-center font-nunito text-xs text-clay-text-muted px-4">
          {t("auth.zalo.termsNote")}
        </p>
      </div>
    </Page>
  );
};

export default LoginPage;
