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

const createResetPasswordSchema = (t: TranslationFunction) => z
  .object({
    token: z.string().uuid(t("validation.resetTokenInvalid")),
    newPassword: z
      .string()
      .min(8, t("validation.passwordMin"))
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        t("validation.passwordStrength")
      ),
    confirmPassword: z.string().min(1, t("validation.confirmPassword")),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: t("validation.passwordMismatch"),
    path: ["confirmPassword"],
  });

type ResetPasswordFormValues = z.infer<ReturnType<typeof createResetPasswordSchema>>;

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useI18n();
  const resetPasswordSchema = useMemo(() => createResetPasswordSchema(t), [t]);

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
          text: t("auth.reset.success"),
        });
        navigate("/login", { replace: true });
      } else {
        openSnackbar({
          type: "error",
          text: t("auth.reset.failed"),
        });
      }
    } catch (error: unknown) {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("auth.reset.expired")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header title={t("auth.reset.header")} showBackIcon={true} onBackClick={() => navigate("/login")} />
      <IconGradients />

      <div className="w-full max-w-sm mx-auto flex flex-col gap-6 px-2 pt-2">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <Logo size={64} alt="FinWise" />
          <div className="space-y-1">
            <h1 className="clay-title-h1 text-clay-primary">{t("auth.reset.title")}</h1>
            <p className="clay-caption">{t("auth.reset.subtitle")}</p>
          </div>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label={t("auth.reset.token")}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              type="text"
              error={errors.token?.message}
              {...register("token")}
              disabled={isLoading}
            />

            <Input
              label={t("auth.reset.newPassword")}
              placeholder="••••••••"
              type="password"
              error={errors.newPassword?.message}
              {...register("newPassword")}
              disabled={isLoading}
            />

            <Input
              label={t("auth.reset.confirmNewPassword")}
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
                  <span>{t("common.processing")}</span>
                </div>
              ) : (
                t("auth.reset.submit")
              )}
            </Button>
          </form>
        </Card>

        <div className="text-center text-sm font-nunito text-clay-text-muted">
          {t("auth.reset.back")}{" "}
          <span
            onClick={() => navigate("/login")}
            className="text-clay-primary font-bold hover:underline cursor-pointer"
          >
            {t("auth.reset.login")}
          </span>
        </div>
      </div>
    </Page>
  );
};

export default ResetPasswordPage;
