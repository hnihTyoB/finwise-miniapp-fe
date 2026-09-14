import React from "react";
import { Header, Page, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useI18n } from "@/i18n";

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <Page className="page min-h-screen bg-clay-bg flex flex-col">
      <Header title="404" showBackIcon onBackClick={() => navigate("/")} />
      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center flex flex-col items-center gap-4">
          <div className="w-20 h-20 rounded-clay-lg bg-clay-warning/15 text-clay-warning flex items-center justify-center shadow-clay-pressed text-3xl font-bold font-baloo">
            404
          </div>
          <div>
            <h1 className="clay-title-h2">Không tìm thấy trang</h1>
            <p className="clay-caption mt-2 text-clay-text-muted">
              Đường dẫn bạn yêu cầu không tồn tại hoặc đã được di chuyển.
            </p>
          </div>
          <Button
            variant="primary"
            className="mt-2 px-6"
            onClick={() => navigate("/", { replace: true })}
          >
            Quay lại trang chủ
          </Button>
        </Card>
      </div>
    </Page>
  );
};

export default NotFoundPage;
