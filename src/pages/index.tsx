import React from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Avatar } from "@/components/ui/Avatar";
import { AIAssistantIcon, IconGradients } from "@/components/ui/icons";

function HomePage() {
  const navigate = useNavigate();

  return (
    <Page className="page flex flex-col justify-between py-8">
      <Header title="FinWise Mini App" showBackIcon={false} />
      <IconGradients />

      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
        {/* Logo/Avatar Area */}
        <div className="relative">
          <Avatar size="lg" className="border-clay-primary" />
          <div className="absolute -bottom-2 -right-2 bg-clay-primary text-white p-2 rounded-full shadow-clay-raised border border-white">
            <AIAssistantIcon size={20} />
          </div>
        </div>

        {/* Text Area */}
        <div className="text-center space-y-2">
          <h1 className="clay-title-h1 text-clay-primary">FinWise</h1>
          <h2 className="clay-title-h3 text-clay-text">Sổ tay Chi tiêu & Báo cáo Tài chính</h2>
          <p className="clay-caption max-w-xs mx-auto">
            Ứng dụng quản lý tài chính cá nhân thông minh tích hợp Trợ lý AI trên nền tảng Zalo Mini App.
          </p>
        </div>

        {/* Info Card */}
        <Card className="w-full max-w-sm">
          <h3 className="font-baloo font-bold text-clay-text text-base mb-1">Thiết kế Claymorphism</h3>
          <p className="text-xs text-clay-text-muted">
            Giao diện đã được cấu hình toàn bộ theo phong cách đất sét 3D mềm mại, bo góc bo tròn chunky và bóng đổ kép dịu mắt.
          </p>
        </Card>
      </div>

      {/* Navigation CTA */}
      <div className="px-4 w-full max-w-sm mx-auto">
        <Button
          variant="primary"
          fullWidth
          onClick={() => navigate("/style-guide")}
        >
          Khám phá Style Guide 🚀
        </Button>
      </div>
    </Page>
  );
}

export default HomePage;
