import React from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/stores/auth-store";
import { AIAssistantIcon, IconGradients, WalletIcon } from "@/components/ui/icons";

function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  return (
    <Page className="page flex flex-col justify-between py-8">
      <Header title="FinWise Mini App" showBackIcon={false} />
      <IconGradients />

      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
        {/* Logo/Avatar Area */}
        <div className="relative">
          <Avatar
            size="lg"
            src={user?.avatarUrl || ""}
            positionX={user?.avatarPositionX}
            positionY={user?.avatarPositionY}
            className="border-clay-primary shadow-clay-hover"
          />
          <div className="absolute -bottom-2 -right-2 bg-clay-primary text-clay-on-primary p-2 rounded-full shadow-clay-raised border border-clay-highlight">
            <AIAssistantIcon size={20} />
          </div>
        </div>

        {/* Text Area */}
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">Chào, {user?.fullName || "Người dùng"}!</h1>
          <h2 className="clay-title-h3 text-clay-text">Sổ tay Chi tiêu & Báo cáo Tài chính</h2>
          <p className="clay-caption max-w-xs mx-auto">
            Tài khoản: <span className="font-semibold text-clay-primary">{user?.email}</span>
          </p>
        </div>

        {/* Info Card */}
        <Card className="w-full max-w-sm">
          <h3 className="font-baloo font-bold text-clay-text text-base mb-1">Xác thực hệ thống</h3>
          <p className="text-xs text-clay-text-muted">
            Bạn đã đăng nhập thành công. Các API tiếp theo sẽ tự động được xác thực nhờ cookie an toàn và cơ chế JWT.
          </p>
        </Card>
      </div>

      {/* Navigation CTA */}
      <div className="px-4 w-full max-w-sm mx-auto flex flex-col gap-3">
        <Button
          variant="primary"
          fullWidth
          onClick={() => navigate("/wallets")}
          className="gap-2"
        >
          Quản lý ví
        </Button>
        <Button
          variant="secondary"
          fullWidth
          onClick={() => navigate("/profile")}
        >
          Trang cá nhân của tôi
        </Button>
        <Button
          variant="secondary"
          fullWidth
          onClick={() => navigate("/style-guide")}
        >
          Khám phá Style Guide
        </Button>
      </div>
    </Page>
  );
}

export default HomePage;
