import React, { useMemo, useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authService } from "@/services/auth.service";
import { IconGradients } from "@/components/ui/icons";
import { Logo } from "@/components/logo";
import { TranslationFunction, useI18n } from "@/i18n";
import { getErrorMessage } from "@/lib/error-message";

const createForgotPasswordSchema = (t: TranslationFunction) => z.object({
  email: z.string().min(1, t("validation.emailRequired")).email(t("validation.emailInvalid")),
});

type ForgotPasswordFormValues = z.infer<ReturnType<typeof createForgotPasswordSchema>>;

const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const { t } = useI18n();
  const forgotPasswordSchema = useMemo(() => createForgotPasswordSchema(t), [t]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setIsLoading(true);
    try {
      const response = await authService.forgotPassword(values);
      if (response.success) {
        openSnackbar({
          type: "success",
          text: t("auth.forgot.successToast"),
        });
        setIsSent(true);
      } else {
        openSnackbar({
          type: "error",
          text: t("auth.forgot.failed"),
        });
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("auth.forgot.failedDetail")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col overflow-y-auto">
      <Header title={t("auth.forgot.header")} showBackIcon={true} onBackClick={() => navigate("/login")} />
      <IconGradients />

      <div className="flex flex-1 items-center justify-center px-4 py-6">
        <div className="w-full max-w-sm flex flex-col gap-5">
          <div className="flex flex-col items-center gap-2 text-center">
            <Logo size={64} alt="FinWise" />
            <div className="space-y-1">
              <h1 className="clay-title-h1 text-clay-primary text-2xl sm:text-3xl">{t("auth.forgot.title")}</h1>
              <p className="clay-caption text-xs sm:text-sm">{t("auth.forgot.subtitle")}</p>
            </div>
          </div>

          {isSent ? (
            <Card className="p-5 text-center space-y-4 shadow-clay-raised">
              <div className="w-16 h-16 bg-clay-info/20 text-clay-info rounded-full flex items-center justify-center mx-auto shadow-clay-raised border border-clay-highlight">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="clay-title-h3 text-clay-primary">{t("auth.forgot.sentTitle")}</h3>
              <p className="clay-body text-sm">
                {t("auth.forgot.sentDescription")}
              </p>
              <Button id="btn-forgot-enter-code" variant="primary" fullWidth onClick={() => navigate("/reset-password")}>
                {t("auth.forgot.enterResetCode")}
              </Button>
            </Card>
          ) : (
            <>
              <Card className="p-5 flex flex-col gap-4 shadow-clay-raised">
                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                  <Input
                    id="forgot-email-input"
                    label={t("auth.forgot.linkedEmail")}
                    placeholder="user@gmail.com"
                    type="email"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register("email")}
                    disabled={isLoading}
                  />

                  <Button id="btn-forgot-submit" variant="primary" type="submit" fullWidth disabled={isLoading} className="mt-1">
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-clay-on-primary border-t-transparent rounded-full animate-spin"></div>
                        <span>{t("auth.forgot.submitting")}</span>
                      </div>
                    ) : (
                      t("auth.forgot.submit")
                    )}
                  </Button>
                </form>
              </Card>

              <div className="text-center text-sm font-nunito text-clay-text-muted">
                {t("auth.forgot.rememberPassword")}{" "}
                <span
                  onClick={() => navigate("/login")}
                  className="text-clay-primary font-bold hover:underline cursor-pointer select-none"
                >
                  {t("auth.forgot.login")}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </Page>
  );
};

export default ForgotPasswordPage;
