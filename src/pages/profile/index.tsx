import React, { useState } from "react";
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
import { uploadService } from "@/services/upload.service";
import { IconGradients } from "@/components/ui/icons";
import {
  AvatarEditorModal,
  AvatarPosition,
} from "@/pages/profile/avatar-editor-modal";

const AVATAR_MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const AVATAR_ACCEPT = "image/jpeg,image/png,image/webp";

// Zod schemas for forms
const profileSchema = z.object({
  fullName: z.string().min(2, "Họ và tên phải từ 2 ký tự trở lên"),
  phoneNumber: z
    .string()
    .regex(/^(0[3|5|7|8|9])+([0-9]{8})$/, "Số điện thoại không hợp lệ (ví dụ: 0912345678)")
    .or(z.literal("")),
  avatarUrl: z.string().url("Đường dẫn ảnh đại diện không hợp lệ").or(z.literal("")),
});

const passwordSchema = z
  .object({
    oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .min(8, "Mật khẩu mới phải từ 8 ký tự trở lên")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Mật khẩu phải chứa ít nhất 1 chữ hoa, 1 chữ thường và 1 chữ số"
      ),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;
type PasswordFormValues = z.infer<typeof passwordSchema>;

const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const queryClient = useQueryClient();
  const { user, setUser, clearAuth } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const [activeTab, setActiveTab] = useState("profile");
  const [isAvatarEditorOpen, setIsAvatarEditorOpen] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarPosition, setAvatarPosition] = useState<AvatarPosition>({
    x: user?.avatarPositionX ?? 50,
    y: user?.avatarPositionY ?? 50,
  });

  const tabs = [
    { key: "profile", label: "Thông Tin" },
    { key: "password", label: "Mật Khẩu" },
    { key: "sessions", label: "Thiết Bị" },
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
        text: "Cập nhật thông tin cá nhân thành công! 🎉",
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
      const apiMessage = (error as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      openSnackbar({
        type: "error",
        text:
          apiMessage ||
          (error instanceof Error ? error.message : "Cập nhật thất bại, vui lòng thử lại."),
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
        throw new Error("Vui lòng chọn ảnh đại diện trước khi lưu.");
      }

      const response = await authService.updateProfile({
        avatarUrl,
        avatarPositionX: avatarPosition.x,
        avatarPositionY: avatarPosition.y,
      });
      if (!response.success || !response.data) {
        throw new Error("Không thể lưu ảnh đại diện vào hồ sơ.");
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
        text: "Đã lưu ảnh và vùng hiển thị!",
      });
    },
    onError: (error: unknown) => {
      const apiMessage = (error as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      openSnackbar({
        type: "error",
        text:
          apiMessage ||
          (error instanceof Error ? error.message : "Tải ảnh đại diện thất bại."),
      });
    },
  });

  const deleteAvatarMutation = useMutation({
    mutationFn: async () => {
      const response = await authService.updateProfile({ avatarUrl: null });
      if (!response.success || !response.data) {
        throw new Error("Không thể xóa ảnh đại diện.");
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
        text: "Đã xóa ảnh đại diện.",
      });
    },
    onError: (error: unknown) => {
      const apiMessage = (error as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      openSnackbar({
        type: "error",
        text:
          apiMessage ||
          (error instanceof Error ? error.message : "Không thể xóa ảnh đại diện."),
      });
    },
  });

  const updatePasswordMutation = useMutation({
    mutationFn: authService.updatePassword,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: "Thay đổi mật khẩu thành công! 🔑",
      });
      resetPasswordForm();
    },
    onError: (error: any) => {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Thay đổi mật khẩu thất bại.",
      });
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: authService.revokeSession,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: "Đã đóng phiên đăng nhập thành công.",
      });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error: any) => {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Không thể đóng phiên đăng nhập.",
      });
    },
  });

  const revokeOtherSessionsMutation = useMutation({
    mutationFn: authService.revokeOtherSessions,
    onSuccess: () => {
      openSnackbar({
        type: "success",
        text: "Đã đăng xuất khỏi tất cả các thiết bị khác thành công! 📱",
      });
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
    },
    onError: (error: any) => {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Không thể đăng xuất các thiết bị khác.",
      });
    },
  });

  const handleLogout = async () => {
    try {
      await authService.logout();
      openSnackbar({
        type: "success",
        text: "Đăng xuất thành công. Hẹn gặp lại bạn! 👋",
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
        text: "Ảnh đại diện phải là JPEG, PNG hoặc WebP.",
      });
      return;
    }
    if (file.size > AVATAR_MAX_FILE_SIZE_BYTES) {
      openSnackbar({
        type: "error",
        text: "Ảnh đại diện không được vượt quá 5 MB.",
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
        text: "Không thể đọc ảnh đã chọn. Vui lòng thử ảnh khác.",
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

  return (
    <Page className="page">
      <Header title="Tài Khoản" showBackIcon={true} onBackClick={() => navigate("/")} />
      <IconGradients />

      <div className="flex flex-col gap-6 mt-4 pb-20">
        {/* User Card Header */}
        <Card className="flex items-center gap-4 py-4 bg-clay-surface border border-clay-highlight/50">
          <button
            type="button"
            aria-label="Chỉnh ảnh đại diện"
            onClick={openAvatarEditor}
            className="group relative rounded-full transition-all duration-200 ease-in-out focus:outline-none focus:ring-4 focus:ring-clay-primary/25 active:scale-95"
          >
            <Avatar
              size="lg"
              src={currentAvatarUrl || ""}
              positionX={user?.avatarPositionX}
              positionY={user?.avatarPositionY}
              className="border-clay-primary shadow-clay-hover"
            />
            <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-clay-highlight bg-clay-primary text-clay-on-primary shadow-clay-raised transition-all duration-200 ease-in-out group-active:shadow-clay-pressed">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4 20 9.5 9 20H4v-5Z" />
                <path d="m12.5 6 5.5 5.5" />
              </svg>
            </span>
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="clay-title-h2 truncate text-clay-primary">{user?.fullName || "Chưa thiết lập"}</h2>
            <p className="clay-caption truncate">{user?.email}</p>
            <div className="mt-1 flex gap-2">
              <Badge type="primary">{user?.role?.name || "USER"}</Badge>
              {user?.isActive && <Badge type="income">Đang hoạt động</Badge>}
            </div>
          </div>
        </Card>

        <Card className="flex items-center justify-between gap-4 p-4">
          <div className="min-w-0">
            <h3 className="clay-title-h3">Giao diện</h3>
            <p className="clay-caption">{theme === "dark" ? "Chế độ tối" : "Chế độ sáng"} · lựa chọn được lưu trên thiết bị</p>
          </div>
          <ThemeToggle theme={theme} onChange={setTheme} />
        </Card>

        {/* Navigation Tabs */}
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

        {/* Tab contents */}
        {activeTab === "profile" && (
          <Card>
            <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">Thông tin cá nhân</h3>
            <form onSubmit={handleProfileSubmit(onProfileSubmit)} className="flex flex-col gap-4">
              <Input
                label="Họ và tên"
                placeholder="Nhập họ và tên..."
                error={profileErrors.fullName?.message}
                {...registerProfile("fullName")}
                disabled={updateProfileMutation.isPending}
              />

              <Input
                label="Số điện thoại"
                placeholder="Nhập số điện thoại..."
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
                {updateProfileMutation.isPending ? "Đang lưu..." : "Cập Nhật Thông Tin"}
              </Button>
            </form>
          </Card>
        )}

        {activeTab === "password" && (
          <Card>
            <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">Đổi mật khẩu</h3>
            <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} className="flex flex-col gap-4">
              <Input
                label="Mật khẩu hiện tại"
                placeholder="Nhập mật khẩu hiện tại..."
                type="password"
                error={passwordErrors.oldPassword?.message}
                {...registerPassword("oldPassword")}
                disabled={updatePasswordMutation.isPending}
              />

              <Input
                label="Mật khẩu mới"
                placeholder="Mật khẩu mới ít nhất 8 ký tự..."
                type="password"
                error={passwordErrors.newPassword?.message}
                {...registerPassword("newPassword")}
                disabled={updatePasswordMutation.isPending}
              />

              <Input
                label="Xác nhận mật khẩu mới"
                placeholder="Nhập lại mật khẩu mới..."
                type="password"
                error={passwordErrors.confirmPassword?.message}
                {...registerPassword("confirmPassword")}
                disabled={updatePasswordMutation.isPending}
              />

              <Button
                variant="primary"
                type="submit"
                fullWidth
                disabled={updatePasswordMutation.isPending}
                className="mt-2"
              >
                {updatePasswordMutation.isPending ? "Đang cập nhật..." : "Đổi Mật Khẩu"}
              </Button>
            </form>
          </Card>
        )}

        {activeTab === "sessions" && (
          <div className="flex flex-col gap-4">
            {/* Revoke All Other Devices Option */}
            <Card className="flex flex-col gap-3">
              <h3 className="clay-title-h3 text-clay-primary-dark">Quản lý phiên đăng nhập</h3>
              <p className="clay-caption">
                Bảo vệ tài khoản bằng cách đăng xuất khỏi tất cả các thiết bị và trình duyệt khác mà bạn đã đăng nhập trước đó.
              </p>
              <Button
                variant="secondary"
                onClick={() => revokeOtherSessionsMutation.mutate()}
                disabled={revokeOtherSessionsMutation.isPending}
                fullWidth
              >
                {revokeOtherSessionsMutation.isPending ? "Đang xử lý..." : "Đăng xuất các thiết bị khác"}
              </Button>
            </Card>

            {/* List of active sessions */}
            <Card>
              <h3 className="clay-title-h3 text-clay-primary-dark mb-4 border-b pb-2">Thiết bị đang hoạt động</h3>
              
              {sessionsLoading && (
                <div className="flex flex-col gap-3">
                  {[1, 2].map((i) => (
                    <div key={i} className="animate-pulse bg-clay-bg h-16 w-full rounded-clay-sm"></div>
                  ))}
                </div>
              )}

              {sessionsError && (
                <div className="text-center py-4">
                  <span className="text-clay-expense text-sm font-semibold">
                    Không thể tải danh sách phiên. Vui lòng thử lại.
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
                            {session.deviceName || "Thiết bị không tên"}
                          </span>
                          {session.isCurrent && (
                            <span className="bg-clay-income/25 text-clay-income text-[10px] font-bold px-2 py-0.5 rounded-full border border-clay-income/20">
                              Thiết bị này
                            </span>
                          )}
                        </div>
                        <p className="clay-caption text-[11px] mt-0.5">IP: {session.ipAddress}</p>
                        <p className="clay-caption text-[11px]">
                          Hoạt động từ: {new Date(session.createdAt).toLocaleString()}
                        </p>
                      </div>
                      
                      {!session.isCurrent && (
                        <button
                          onClick={() => revokeSessionMutation.mutate(session.id)}
                          disabled={revokeSessionMutation.isPending}
                          className="text-xs font-nunito font-semibold text-clay-expense hover:underline bg-transparent border-none p-1 focus:outline-none disabled:opacity-50"
                        >
                          Đăng xuất
                        </button>
                      )}
                    </div>
                  ))}

                  {sessionsResponse.data.length === 0 && (
                    <p className="text-center clay-caption py-4">Không có phiên đăng nhập nào khác.</p>
                  )}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Global Logout Button */}
        <div className="px-4">
          <Button variant="secondary" onClick={handleLogout} fullWidth className="text-clay-expense">
            Đăng Xuất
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
