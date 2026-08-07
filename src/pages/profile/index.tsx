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
import { useAuthStore } from "@/stores/auth-store";
import { authService } from "@/services/auth.service";
import { IconGradients } from "@/components/ui/icons";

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
  const [activeTab, setActiveTab] = useState("profile");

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
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phoneNumber: user?.phoneNumber || "",
      avatarUrl: user?.avatarUrl || "",
    },
  });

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
    onSuccess: async () => {
      openSnackbar({
        type: "success",
        text: "Cập nhật thông tin cá nhân thành công! 🎉",
      });
      // Refetch user data
      try {
        const meRes = await authService.getMe();
        if (meRes.success && meRes.data) {
          setUser(meRes.data);
          resetProfileForm({
            fullName: meRes.data.fullName || "",
            phoneNumber: meRes.data.phoneNumber || "",
            avatarUrl: meRes.data.avatarUrl || "",
          });
        }
      } catch (err) {
        console.error("Refetch user profile failed", err);
      }
    },
    onError: (error: any) => {
      openSnackbar({
        type: "error",
        text: error.response?.data?.message || "Cập nhật thất bại, vui lòng thử lại.",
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
        <Card className="flex items-center gap-4 py-4 bg-clay-surface border border-white/50">
          <Avatar size="lg" src={user?.avatarUrl || ""} className="border-clay-primary shadow-clay-hover" />
          <div className="flex-1 min-w-0">
            <h2 className="clay-title-h2 truncate text-clay-primary">{user?.fullName || "Chưa thiết lập"}</h2>
            <p className="clay-caption truncate">{user?.email}</p>
            <div className="mt-1 flex gap-2">
              <Badge type="primary">{user?.role?.name || "USER"}</Badge>
              {user?.isActive && <Badge type="income">Đang hoạt động</Badge>}
            </div>
          </div>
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
                placeholder="Nhập số điện thoại (ví dụ: 0912345678)..."
                error={profileErrors.phoneNumber?.message}
                {...registerProfile("phoneNumber")}
                disabled={updateProfileMutation.isPending}
              />

              <Input
                label="Đường dẫn ảnh đại diện (Avatar URL)"
                placeholder="Nhập liên kết ảnh..."
                error={profileErrors.avatarUrl?.message}
                {...registerProfile("avatarUrl")}
                disabled={updateProfileMutation.isPending}
              />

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
            Đăng Xuất Tài Khoản
          </Button>
        </div>
      </div>
    </Page>
  );
};

export default ProfilePage;
