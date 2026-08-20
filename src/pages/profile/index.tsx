import React, { useMemo, useState } from "react";
import { Page, Header, useNavigate, useSnackbar } from "zmp-ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useAuthStore } from "@/stores/auth-store";
import { useThemeStore } from "@/stores/theme-store";
import { authService } from "@/services/auth.service";
import { EyeIcon, EyeOffIcon, IconGradients, ShieldIcon } from "@/components/ui/icons";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { PERMISSIONS } from "@/common/constants";
import {
  AvatarEditorModal,
  AvatarPosition,
} from "@/pages/profile/avatar-editor-modal";
import { TranslationFunction, useI18n } from "@/i18n";
import { getErrorMessage, LocalizedError } from "@/lib/error-message";

const AVATAR_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";

// Zod schemas for forms
const createProfileSchema = (t: TranslationFunction) => z.object({
  fullName: z.string().min(2, t("validation.fullNameMin")),
  phoneNumber: z
    .string()
    .regex(/^(0[3|5|7|8|9])+([0-9]{8})$/, t("validation.phoneInvalid"))
    .or(z.literal("")),
  avatarUrl: z.string().url(t("validation.avatarUrlInvalid")).or(z.literal("")),
});

const createPasswordSchema = (t: TranslationFunction) => z
  .object({
    oldPassword: z.string().min(1, t("validation.currentPasswordRequired")),
    newPassword: z
      .string()
      .min(8, t("validation.newPasswordMin"))
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        t("validation.passwordStrength")
      ),
    confirmPassword: z.string().min(1, t("validation.confirmNewPassword")),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: t("validation.passwordMismatch"),
    path: ["confirmPassword"],
  });

type ProfileFormValues = z.infer<ReturnType<typeof createProfileSchema>>;
type PasswordFormValues = z.infer<ReturnType<typeof createPasswordSchema>>;

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { user, setUser, clearAuth } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { formatDate, t } = useI18n();
  const profileSchema = useMemo(() => createProfileSchema(t), [t]);
  const passwordSchema = useMemo(() => createPasswordSchema(t), [t]);
  const [activeTab, setActiveTab] = useState("profile");
  const [isAvatarEditorOpen, setIsAvatarEditorOpen] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarPosition, setAvatarPosition] = useState<AvatarPosition>({
    x: user?.avatarPositionX ?? 50,
    y: user?.avatarPositionY ?? 50,
  });
  const [passwordVisibility, setPasswordVisibility] = useState<
    Record<keyof PasswordFormValues, boolean>
  >({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  const tabs = [
    { key: "profile", label: t("profile.tabs.info") },
    { key: "password", label: t("profile.tabs.password") },
    { key: "sessions", label: t("profile.tabs.devices") },
  ];

  // Forms setup
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors },
    reset: resetProfileForm,
    setValue: setProfileValue,
    watch: watchProfile,
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phoneNumber: user?.phoneNumber || "",
      avatarUrl: user?.avatarUrl || "",
    },
  });

  const currentAvatarUrl = watchProfile("avatarUrl");

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    formState: { errors: passwordErrors },
    reset: resetPasswordForm,
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  // React Query for active sessions list
  const { data: sessionsResponse, isLoading: sessionsLoading, error: sessionsError } = useQuery({
    queryKey: ["sessions"],
    queryFn: authService.getSessions,
    enabled: activeTab === "sessions",
  });

  // Mutations
  const updateProfileMutation = useMutation({
    mutationFn: authService.updateProfile,
    onSuccess: (response) => {
      openSnackbar({
        type: "success",
        text: t("profile.updateSuccess"),
      });
      if (response.success && response.data) {
        setUser(response.data);
        resetProfileForm({
          fullName: response.data.fullName || "",
          phoneNumber: response.data.phoneNumber || "",
          avatarUrl: response.data.avatarUrl || "",
        });
      }
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.updateFailed")),
      });
    },
  });

  const saveAvatarMutation = useMutation({
    mutationFn: async () => {
      let avatarUrl = currentAvatarUrl || user?.avatarUrl || null;
      if (avatarFile) {
        const upload = await uploadService.uploadAvatar(avatarFile);
        avatarUrl = upload.publicUrl;
      }
      if (!avatarUrl) {
        throw new LocalizedError(t("profile.avatarSelectRequired"));
      }

      const response = await authService.updateProfile({
        avatarUrl,
        avatarPositionX: avatarPosition.x,
        avatarPositionY: avatarPosition.y,
      });
      if (!response.success || !response.data) {
        throw new LocalizedError(t("profile.avatarSaveFailed"));
      }
      return response.data;
    },
    onSuccess: (updatedUser) => {
      setProfileValue("avatarUrl", updatedUser.avatarUrl || "", { shouldDirty: false });
      setUser(updatedUser);
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      setIsAvatarEditorOpen(false);
      openSnackbar({
        type: "success",
        text: t("profile.avatarSaveSuccess"),
      });
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.avatarUploadFailed")),
      });
    },
  });

  const deleteAvatarMutation = useMutation({
    mutationFn: async () => {
      const response = await authService.updateProfile({ avatarUrl: null });
      if (!response.success || !response.data) {
        throw new LocalizedError(t("profile.avatarDeleteFailed"));
      }
      return response.data;
    },
    onSuccess: (updatedUser) => {
      setProfileValue("avatarUrl", "", { shouldDirty: false });
      setUser(updatedUser);
      setAvatarFile(null);
      setAvatarPreviewUrl(null);
      setAvatarPosition({ x: 50, y: 50 });
      setIsAvatarEditorOpen(false);
      openSnackbar({
        type: "success",
        text: t("profile.avatarDeleteSuccess"),
      });
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.avatarDeleteFailed")),
      });
    },
  });

  const updatePasswordMutation = useMutation({
    mutationFn: authService.updatePassword,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: t("profile.passwordSuccess"),
      });
      resetPasswordForm();
      setPasswordVisibility({
        oldPassword: false,
        newPassword: false,
        confirmPassword: false,
      });
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.passwordFailed")),
      });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: authService.revokeSession,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: t("profile.revokeSuccess"),
      });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.revokeFailed")),
      });
    },
  });

  const revokeOtherSessionsMutation = useMutation({
    mutationFn: authService.revokeOtherSessions,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: t("profile.logoutOthersSuccess"),
      });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error: unknown) => {
      openSnackbar({
        type: "error",
        text: getErrorMessage(error, t("profile.logoutOthersFailed")),
      });
    },
  });

  const handleLogout = async () => {
    try {
      await authService.logout();
      openSnackbar({
        type: "success",
        text: t("profile.logoutSuccess"),
      });
    } catch (err) {
      // Still clear local auth state if logout call fails (e.g. server down)
    } finally {
      clearAuth();
      navigate("/login", { replace: true });
    }
  };

  const onProfileSubmit = (values: ProfileFormValues) => {
    updateProfileMutation.mutate(values);
  };

  const handleAvatarChange = (file: File) => {
    if (!AVATAR_ACCEPT.split(",").includes(file.type)) {
      openSnackbar({
        type: "error",
        text: t("profile.avatarTypeInvalid"),
      });
      return;
    }
    if (file.size > AVATAR_MAX_FILE_SIZE_BYTES) {
      openSnackbar({
        type: "error",
        text: t("profile.avatarSizeInvalid"),
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarFile(file);
        setAvatarPreviewUrl(reader.result);
        setAvatarPosition({ x: 50, y: 50 });
      }
    };
    reader.onerror = () => {
      openSnackbar({
        type: "error",
        text: t("profile.avatarReadFailed"),
      });
    };
    reader.readAsDataURL(file);
  };

  const openAvatarEditor = () => {
    setAvatarFile(null);
    setAvatarPreviewUrl(user?.avatarUrl || null);
    setAvatarPosition({
      x: user?.avatarPositionX ?? 50,
      y: user?.avatarPositionY ?? 50,
    });
    setIsAvatarEditorOpen(true);
  };

  const closeAvatarEditor = () => {
    if (saveAvatarMutation.isPending || deleteAvatarMutation.isPending) return;
    setAvatarFile(null);
    setAvatarPreviewUrl(null);
    setIsAvatarEditorOpen(false);
  };

  const onPasswordSubmit = (values: PasswordFormValues) => {
    updatePasswordMutation.mutate({
      oldPassword: values.oldPassword,
      newPassword: values.newPassword,
    });
  };

  const renderPasswordVisibilityToggle = (field: keyof PasswordFormValues) => {
    const isVisible = passwordVisibility[field];

    return (
      <button
        type="button"
        aria-label={t(isVisible ? "profile.hidePassword" : "profile.showPassword")}
        aria-pressed={isVisible}
        onClick={() =>
          setPasswordVisibility((current) => ({
            ...current,
            [field]: !current[field],
          }))
        }
        disabled={updatePasswordMutation.isPending}
        className="flex h-8 w-8 items-center justify-center rounded-full text-clay-text-muted transition-all duration-200 ease-in-out hover:bg-clay-primary/10 hover:text-clay-primary focus:outline-none focus:ring-2 focus:ring-clay-primary/30 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isVisible ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    );
  };

  return (
    <Page className="page">
      <Header title={t("profile.header")} showBackIcon={true} onBackClick={() => navigate("/")} />
      <IconGradients />

      <div className="flex flex-col gap-6 mt-4 pb-20">
        {/* User Card Header */}
        <Card className="flex items-center gap-4 py-4 bg-clay-surface border border-clay-highlight/50">
          <div className="relative h-20 w-20 flex-none">
            <button
              type="button"
              aria-label={t("profile.editAvatar")}
              onClick={openAvatarEditor}
              className="flex h-20 w-20 items-center justify-center rounded-full p-0 leading-none transition-all duration-200 ease-in-out focus:outline-none focus:ring-4 focus:ring-clay-primary/25 active:scale-95"
            >
              <Avatar
                size="lg"
                src={currentAvatarUrl || ""}
                positionX={user?.avatarPositionX}
                positionY={user?.avatarPositionY}
                className="pointer-events-none border-clay-primary shadow-clay-hover"
              />
            </button>
            <span className="pointer-events-none absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-clay-highlight bg-clay-primary text-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4 20 9.5 9 20H4v-5Z" />
                <path d="m12.5 6 5.5 5.5" />
              </svg>
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="clay-title-h2 truncate text-clay-primary">{user?.fullName || t("profile.notSet")}</h2>
            <p className="clay-caption truncate">{user?.email}</p>
            <div className="mt-1 flex gap-2">
              <Badge type="primary">{user?.role?.name || "USER"}</Badge>
              {user?.isActive && <Badge type="income">{t("common.active")}</Badge>}
            </div>
          </div>
        </Card>

        <Card className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <h3 className="clay-title-h3">{t("theme.section")}</h3>
            <p className="clay-caption">{t(theme === "dark" ? "theme.dark" : "theme.light")} · {t("theme.saved")}</p>
          </div>
          <ThemeToggle theme={theme} onChange={setTheme} />
        </Card>

        {/* Navigation Tabs */}
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {/* Tab contents */}
        {activeTab === "profile" && (
          <Card>
            <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">{t("profile.personalInfo")}</h3>
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="flex flex-col gap-4">
              <Input
                label={t("profile.fullName")}
                placeholder={t("profile.fullNamePlaceholder")}
                error={profileErrors.fullName?.message}
                {...registerProfile("fullName")}
                disabled={updateProfileMutation.isPending}
              />

              <Input
                label={t("profile.phone")}
                placeholder={t("profile.phonePlaceholder")}
                error={profileErrors.phoneNumber?.message}
                {...registerProfile("phoneNumber")}
                disabled={updateProfileMutation.isPending}
              />

              <input type="hidden" {...registerProfile("avatarUrl")} />

              <Button
                variant="primary"
                type="submit"
                fullWidth
                disabled={updateProfileMutation.isPending}
                className="mt-2"
              >
                {updateProfileMutation.isPending ? t("common.saving") : t("profile.update")}
              </Button>
            </form>
          </Card>
        )}

        {activeTab === "password" && (
          <Card>
            <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">{t("profile.changePassword")}</h3>
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="flex flex-col gap-4">
              <Input
                label={t("profile.currentPassword")}
                placeholder={t("profile.currentPasswordPlaceholder")}
                type={passwordVisibility.oldPassword ? "text" : "password"}
                autoComplete="current-password"
                error={passwordErrors.oldPassword?.message}
                {...registerPassword("oldPassword")}
                disabled={updatePasswordMutation.isPending}
                endAdornment={renderPasswordVisibilityToggle("oldPassword")}
              />

              <Input
                label={t("profile.newPassword")}
                placeholder={t("profile.newPasswordPlaceholder")}
                type={passwordVisibility.newPassword ? "text" : "password"}
                autoComplete="new-password"
                error={passwordErrors.newPassword?.message}
                {...registerPassword("newPassword")}
                disabled={updatePasswordMutation.isPending}
                endAdornment={renderPasswordVisibilityToggle("newPassword")}
              />

              <Input
                label={t("profile.confirmNewPassword")}
                placeholder={t("profile.confirmNewPasswordPlaceholder")}
                type={passwordVisibility.confirmPassword ? "text" : "password"}
                autoComplete="new-password"
                error={passwordErrors.confirmPassword?.message}
                {...registerPassword("confirmPassword")}
                disabled={updatePasswordMutation.isPending}
                endAdornment={renderPasswordVisibilityToggle("confirmPassword")}
              />

              <Button
                variant="primary"
                type="submit"
                fullWidth
                disabled={updatePasswordMutation.isPending}
                className="mt-2"
              >
                {updatePasswordMutation.isPending ? t("common.updating") : t("profile.passwordSubmit")}
              </Button>
            </form>
          </Card>
        )}

        {activeTab === "sessions" && (
          <div className="flex flex-col gap-4">
            {/* Revoke All Other Devices Option */}
            <Card className="flex flex-col gap-3">
              <h3 className="clay-title-h3 text-clay-primary-dark">{t("profile.sessionManagement")}</h3>
              <p className="clay-caption">
                {t("profile.sessionDescription")}
              </p>
              <Button
                variant="secondary"
                onClick={() => revokeOtherSessionsMutation.mutate()}
                disabled={revokeOtherSessionsMutation.isPending}
                fullWidth
              >
                {revokeOtherSessionsMutation.isPending ? t("common.processing") : t("profile.logoutOthers")}
              </Button>
            </Card>

            {/* List of active sessions */}
            <Card>
              <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">{t("profile.activeDevices")}</h3>
              
              {sessionsLoading && (
                <div className="flex flex-col gap-3" aria-label={t("profile.sessionsLoading")}>
                  {[1, 2].map((i) => (
                    <div key={i} className="animate-pulse bg-clay-bg h-16 w-full rounded-clay-sm"></div>
                  ))}
                </div>
              )}

              {sessionsError && (
                <div className="text-center py-4">
                  <span className="text-clay-expense text-sm font-semibold">
                    {t("profile.sessionsFailed")}
                  </span>
                </div>
              )}

              {sessionsResponse?.success && sessionsResponse.data && (
                <div className="flex flex-col gap-4 divide-y divide-clay-text/5">
                  {sessionsResponse.data.map((session, idx) => (
                    <div
                      key={session.id}
                      className={`flex justify-between items-start pt-3 ${idx === 0 ? "pt-0" : ""}`}
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-nunito font-bold text-sm text-clay-text truncate">
                            {session.deviceName || t("profile.unnamedDevice")}
                          </span>
                          {session.isCurrent && (
                            <span className="bg-clay-income/25 text-clay-income text-[10px] font-bold px-2 py-0.5 rounded-full border border-clay-income/20">
                              {t("profile.thisDevice")}
                            </span>
                          )}
                        </div>
                        <p className="clay-caption text-[11px] mt-0.5">{t("profile.ipAddress", { address: session.ipAddress })}</p>
                        <p className="clay-caption text-[11px]">
                          {t("profile.activeSince", { date: formatDate(session.createdAt, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) })}
                        </p>
                      </div>
                      
                      {!session.isCurrent && (
                        <button
                          onClick={() => revokeSessionMutation.mutate(session.id)}
                          disabled={revokeSessionMutation.isPending}
                          className="text-xs font-nunito font-semibold text-clay-expense hover:underline bg-transparent border-none p-1 focus:outline-none disabled:opacity-50"
                        >
                          {t("profile.logoutDevice")}
                        </button>
                      )}
                    </div>
                  ))}

                  {sessionsResponse.data.length === 0 && (
                    <p className="text-center clay-caption py-4">{t("profile.noSessions")}</p>
                  )}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* RBAC Management Entry Point */}
        <PermissionGate permission={PERMISSIONS.ROLE_READ}>
          <div className="px-4">
            <Button
              variant="secondary"
              onClick={() => navigate("/roles")}
              fullWidth
              className="gap-2 bg-clay-primary/10 text-clay-primary font-bold"
            >
              <ShieldIcon size={18} />
              {t("rbac.header") || "Phân quyền & Vai trò"}
            </Button>
          </div>
        </PermissionGate>

        {/* Global Logout Button */}
        <div className="px-4">
          <Button variant="secondary" onClick={handleLogout} fullWidth className="text-clay-expense">
            {t("profile.logout")}
          </Button>
        </div>
      </div>

      <AvatarEditorModal
        isOpen={isAvatarEditorOpen}
        imageUrl={avatarPreviewUrl}
        position={avatarPosition}
        hasStoredAvatar={Boolean(user?.avatarUrl)}
        isSaving={saveAvatarMutation.isPending || deleteAvatarMutation.isPending}
        onClose={closeAvatarEditor}
        onFileChange={handleAvatarChange}
        onPositionChange={setAvatarPosition}
        onSave={() => saveAvatarMutation.mutate()}
        onDelete={() => deleteAvatarMutation.mutate()}
      />
    </Page>
  );
};

export default ProfilePage;
