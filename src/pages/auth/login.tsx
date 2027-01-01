import React, { useEffect, useMemo, useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import {
  IconGradients,
  EyeIcon,
  EyeOffIcon,
  ShieldCheckIcon,
  ChevronDownIcon,
  CheckIcon,
} from "@/components/ui/icons";
import { Logo } from "@/components/logo";
import { useAuthStore } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import { authService } from "@/services/auth.service";
import { prewarmBackend } from "@/lib/api-client";
import { getErrorMessage } from "@/lib/error-message";
import { safeStorage } from "@/lib/storage";
import { TranslationFunction, useI18n } from "@/i18n";
import { SavedAccount } from "@/types/account";

const REMEMBERED_EMAIL_KEY = "finwise.rememberedEmail";
const LOGIN_CONTEXT_STORAGE_KEY = "finwise.loginContextOpen";

const getRememberedEmail = (): string => {
  return safeStorage.getItem(REMEMBERED_EMAIL_KEY) || "";
};

const updateRememberedEmail = (email: string, shouldRemember: boolean): void => {
  if (shouldRemember) {
    safeStorage.setItem(REMEMBERED_EMAIL_KEY, email);
  } else {
    safeStorage.removeItem(REMEMBERED_EMAIL_KEY);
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
  const setGuestMode = useAuthStore((state) => state.setGuestMode);
  const { t } = useI18n();

  const savedAccounts = useAccountStore((state) => state.savedAccounts);
  const switchAccount = useAccountStore((state) => state.switchAccount);
  const isSwitching = useAccountStore((state) => state.isSwitching);
  const removeSavedAccount = useAccountStore((state) => state.removeSavedAccount);

  const isAddAccountMode =
    typeof window !== "undefined" && window.location.search.includes("mode=add-account");
  const [showOtherAccountForm, setShowOtherAccountForm] = useState(isAddAccountMode);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  useEffect(() => {
    prewarmBackend();
  }, []);

  useEffect(() => {
    if (!isSubmitting) {
      setIsServerWaking(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setIsServerWaking(true);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [isSubmitting]);
  const [rememberedEmail] = useState(getRememberedEmail);
  const loginSchema = useMemo(() => createLoginSchema(t), [t]);

  const [isContextOpen, setIsContextOpen] = useState<boolean>(() => {
    const saved = safeStorage.getItem(LOGIN_CONTEXT_STORAGE_KEY);
    return saved !== null ? saved === "true" : true;
  });

  const toggleContext = () => {
    setIsContextOpen((prev) => {
      const next = !prev;
      safeStorage.setItem(LOGIN_CONTEXT_STORAGE_KEY, String(next));
      return next;
    });
  };

  const isBusy = isSubmitting || isSwitching;

  const handleGuestExplore = () => {
    setGuestMode();
    const guestMsg =
      t("guest.bannerMessage") !== "guest.bannerMessage"
        ? t("guest.bannerMessage")
      : t("auth.guest.bannerMessage") !== "auth.guest.bannerMessage"
      ? t("auth.guest.bannerMessage")
      : "Bạn đang trải nghiệm FinWise với dữ liệu mẫu.";
    openSnackbar({
      type: "info",
      text: guestMsg,
    });
    navigate("/", { replace: true });
  };

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail,
      password: "",
      rememberMe: Boolean(rememberedEmail),
    },
  });

  const handleSelectSavedAccount = async (account: SavedAccount) => {
    if (isBusy) return;

    if (account.isExpired) {
      setShowOtherAccountForm(true);
      setValue("email", account.email || account.phoneNumber || "");
      openSnackbar({
        type: "warning",
        text:
          t("auth.switcher.expiredPrompt") !== "auth.switcher.expiredPrompt"
            ? t("auth.switcher.expiredPrompt")
            : "Phiên đăng nhập đã hết hạn. Vui lòng nhập mật khẩu.",
      });
      return;
    }

    const result = await switchAccount(account.id);
    if (result.success) {
      openSnackbar({
        type: "success",
        text: t("auth.login.success"),
      });
      navigate("/", { replace: true });
    } else if (result.error === "EXPIRED") {
      setShowOtherAccountForm(true);
      setValue("email", account.email || account.phoneNumber || "");
      openSnackbar({
        type: "warning",
        text:
          t("auth.switcher.expiredPrompt") !== "auth.switcher.expiredPrompt"
            ? t("auth.switcher.expiredPrompt")
            : "Phiên đăng nhập đã hết hạn. Vui lòng nhập mật khẩu.",
      });
    } else {
      openSnackbar({
        type: "error",
        text:
          t("auth.switcher.switchFailed") !== "auth.switcher.switchFailed"
            ? t("auth.switcher.switchFailed")
            : "Không thể đăng nhập tài khoản này, vui lòng thử lại.",
      });
    }
  };

  const onSubmit = async (values: LoginFormValues) => {
    setIsSubmitting(true);
    try {
      const response = await authService.login({
        email: values.email,
        password: values.password,
      });

      if (response.success && response.data) {
        // Guard check: is user already active?
        const currentUser = useAuthStore.getState().user;
        if (currentUser && currentUser.id === response.data.user.id) {
          openSnackbar({
            type: "info",
            text:
              t("auth.switcher.alreadyActive") !== "auth.switcher.alreadyActive"
                ? t("auth.switcher.alreadyActive")
                : "Bạn hiện đang đăng nhập bằng tài khoản này.",
          });
          navigate("/", { replace: true });
          return;
        }

        // Save account into useAccountStore
        await useAccountStore
          .getState()
          .addOrUpdateAccount(response.data.user, response.data.refreshToken || "");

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

  // Determine whether to display the Account Chooser
  const hasSavedAccounts = savedAccounts.length > 0;
  const showAccountChooser = hasSavedAccounts && !showOtherAccountForm;

  return (
    <Page className="page flex flex-col overflow-y-auto">
      <Header
        title={
          showAccountChooser
            ? (t("auth.login.chooseAccount") !== "auth.login.chooseAccount"
                ? t("auth.login.chooseAccount")
                : "Chọn tài khoản")
            : t("auth.login.header")
        }
        showBackIcon={false}
      />
      <IconGradients />

      <div className="flex flex-1 items-center justify-center px-4 py-6">
        <div className="w-full max-w-sm flex flex-col gap-4">
          {/* Top: Branding */}
          <div className="flex flex-col items-center gap-2 text-center">
            <Logo size={64} alt="FinWise" />
            <div className="space-y-1">
              <h1 className="clay-title-h1 text-clay-primary text-2xl sm:text-3xl">FinWise</h1>
              <p className="clay-caption text-xs sm:text-sm font-medium text-clay-primary/80">
                {t("auth.login.appDescription")}
              </p>
            </div>
          </div>

          {/* Context Notice Card */}
          <div className="rounded-2xl bg-clay-primary/10 border border-clay-primary/25 p-3 shadow-clay-card text-left transition-all">
            <div
              className="flex items-center justify-between cursor-pointer select-none"
              onClick={toggleContext}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleContext();
                }
              }}
            >
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-clay-primary/20 text-clay-primary">
                  <ShieldCheckIcon size={14} />
                </div>
                <h2 className="font-baloo text-xs font-bold text-clay-primary uppercase tracking-wider">
                  {t("auth.login.contextTitle")}
                </h2>
              </div>
              <button
                type="button"
                className="flex items-center gap-1 text-[11px] font-medium text-clay-primary hover:text-clay-primary-dark transition-colors px-1.5 py-0.5 rounded-md hover:bg-clay-primary/10"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleContext();
                }}
                aria-expanded={isContextOpen}
                aria-label={
                  isContextOpen ? t("auth.login.contextCollapse") : t("auth.login.contextExpand")
                }
              >
                <span>
                  {isContextOpen ? t("auth.login.contextCollapse") : t("auth.login.contextExpand")}
                </span>
                <ChevronDownIcon
                  size={14}
                  className={`transition-transform duration-200 ${isContextOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>

            {isContextOpen && (
              <div className="mt-2.5 pt-2.5 border-t border-clay-primary/15">
                <p className="font-nunito text-[11px] text-clay-text-muted leading-relaxed">
                  {t("auth.login.contextNotice")}
                </p>
              </div>
            )}
          </div>

          {/* View 1: Account Chooser (Google-Style) */}
          {showAccountChooser ? (
            <Card className="p-5 flex flex-col gap-4 shadow-clay-raised animate-fadeIn">
              <div className="space-y-1 text-center">
                <h2 className="font-baloo font-bold text-base text-clay-text">
                  {t("auth.login.chooseAccountTitle") !== "auth.login.chooseAccountTitle"
                    ? t("auth.login.chooseAccountTitle")
                    : "Chọn tài khoản để tiếp tục"}
                </h2>
                <p className="font-nunito text-xs text-clay-text-muted">
                  {t("auth.login.chooseAccountSubtitle") !== "auth.login.chooseAccountSubtitle"
                    ? t("auth.login.chooseAccountSubtitle")
                    : "Chạm để đăng nhập ngay mà không cần mật khẩu"}
                </p>
              </div>

              {/* List of saved accounts */}
              <div className="flex flex-col gap-2">
                {savedAccounts.map((account) => {
                  const isExpired = account.isExpired;
                  return (
                    <div
                      key={account.id}
                      onClick={() => handleSelectSavedAccount(account)}
                      className={`
                        group flex items-center justify-between p-3 rounded-clay-lg transition-all duration-200 select-none
                        bg-clay-surface border border-clay-highlight/60 shadow-clay-raised
                        hover:-translate-y-0.5 hover:shadow-clay-hover cursor-pointer active:scale-[0.99]
                        ${isBusy ? "opacity-60 pointer-events-none" : ""}
                      `}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <Avatar
                          size="sm"
                          src={account.avatarUrl || undefined}
                          alt={account.fullName || t("common.user")}
                          positionX={account.avatarPositionX}
                          positionY={account.avatarPositionY}
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="font-baloo font-bold text-xs sm:text-sm text-clay-text truncate max-w-[150px] sm:max-w-[200px]">
                            {account.fullName || t("common.user")}
                          </span>
                          <span className="font-nunito text-[11px] text-clay-text-muted truncate max-w-[150px] sm:max-w-[200px]">
                            {account.email || account.phoneNumber || ""}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isExpired ? (
                          <span className="inline-flex items-center bg-clay-warning/25 text-clay-warning text-[10px] font-bold px-2 py-0.5 rounded-full border border-clay-warning/20">
                            {t("auth.switcher.expiredBadge") !== "auth.switcher.expiredBadge"
                              ? t("auth.switcher.expiredBadge")
                              : "Hết hạn"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center bg-clay-primary/20 text-clay-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-clay-primary/20">
                            {t("auth.switcher.fastLogin") !== "auth.switcher.fastLogin"
                              ? t("auth.switcher.fastLogin")
                              : "Đăng nhập"}
                          </span>
                        )}

                        <button
                          type="button"
                          title={
                            t("auth.switcher.removeTitle") !== "auth.switcher.removeTitle"
                              ? t("auth.switcher.removeTitle")
                              : "Xóa khỏi máy"
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSavedAccount(account.id);
                          }}
                          className="p-1 rounded-full text-clay-text-muted hover:text-clay-expense hover:bg-clay-expense/10 transition-colors focus:outline-none"
                        >
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action: Use Another Account */}
              <Button
                variant="secondary"
                fullWidth
                onClick={() => setShowOtherAccountForm(true)}
                className="font-semibold text-xs py-2.5 shadow-clay-raised gap-1.5"
              >
                <span>+</span>
                <span>
                  {t("auth.login.useAnotherAccount") !== "auth.login.useAnotherAccount"
                    ? t("auth.login.useAnotherAccount")
                    : "Đăng nhập bằng tài khoản khác"}
                </span>
              </Button>
            </Card>
          ) : (
            /* View 2: Standard Login Form */
            <Card className="p-5 flex flex-col gap-4 shadow-clay-raised animate-fadeIn">
              {hasSavedAccounts && (
                <div className="flex items-center justify-between pb-1">
                  <button
                    type="button"
                    onClick={() => setShowOtherAccountForm(false)}
                    className="flex items-center gap-1 font-nunito text-xs text-clay-primary font-bold hover:underline focus:outline-none"
                  >
                    <span>←</span>
                    <span>
                      {t("auth.login.backToSavedAccounts") !== "auth.login.backToSavedAccounts"
                        ? t("auth.login.backToSavedAccounts")
                        : "Chọn tài khoản đã lưu"}
                    </span>
                  </button>
                </div>
              )}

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
                  disabled={isSubmitting}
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
                      disabled={isSubmitting}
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
                      disabled={isSubmitting}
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

                {isSubmitting && isServerWaking && (
                  <p
                    role="status"
                    className="rounded-clay-sm bg-clay-primary/10 px-3 py-2 text-center font-nunito text-xs font-semibold text-clay-primary animate-pulse"
                  >
                    {t("auth.login.serverWaking")}
                  </p>
                )}
              </form>
            </Card>
          )}

          {/* Link to Register */}
          <div className="text-center text-sm font-nunito text-clay-text-muted">
            {t("auth.login.noAccount")}{" "}
            <span
              onClick={() => navigate("/register")}
              className="text-clay-primary font-bold hover:underline cursor-pointer select-none"
            >
              {t("auth.login.registerNow")}
            </span>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3 my-0.5">
            <div className="h-[1px] flex-1 bg-clay-border/40" />
            <span className="font-nunito text-xs font-semibold text-clay-text-muted uppercase tracking-wider">
              {t("auth.login.or")}
            </span>
            <div className="h-[1px] flex-1 bg-clay-border/40" />
          </div>

          {/* Action: Guest Exploration Mode */}
          <div className="flex flex-col gap-1.5">
            <Button
              id="btn-guest-explore"
              variant="secondary"
              fullWidth
              onClick={handleGuestExplore}
              className="border border-clay-primary/30 font-semibold shadow-clay-hover active:scale-[0.98] py-2.5"
            >
              {t("auth.login.guestExplore")}
            </Button>
            <p className="text-center font-nunito text-[11px] text-clay-text-muted">
              {t("auth.login.guestExploreSubtext")}
            </p>
          </div>
        </div>
      </div>
    </Page>
  );
};

export default LoginPage;
