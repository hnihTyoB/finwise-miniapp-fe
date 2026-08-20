import React from 'react';
import { Page, Header, useNavigate } from 'zmp-ui';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { LockIcon, IconGradients } from '@/components/ui/icons';
import { useI18n } from '@/i18n';

export interface AccessDeniedProps {
  title?: string;
  description?: string;
}

export const AccessDenied: React.FC<AccessDeniedProps> = ({
  title,
  description,
}) => {
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <Page className="page">
      <Header title={t('common.error') || 'Truy cập'} showBackIcon onBackClick={() => navigate('/')} />
      <IconGradients />
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <Card className="w-full max-w-sm flex flex-col items-center gap-4 py-8 px-6">
          <div className="w-16 h-16 rounded-full bg-clay-expense/15 text-clay-expense flex items-center justify-center shadow-clay-pressed">
            <LockIcon size={32} />
          </div>
          <div>
            <h2 className="clay-title-h2 text-clay-expense mb-1">
              {title || t('rbac.accessDenied') || 'Không có quyền truy cập'}
            </h2>
            <p className="clay-caption text-xs leading-relaxed">
              {description ||
                t('rbac.accessDeniedDesc') ||
                'Bạn không có quyền hạn để truy cập hoặc thực hiện thao tác này. Vui lòng liên hệ Quản trị viên để được cấp quyền.'}
            </p>
          </div>
          <Button
            variant="primary"
            fullWidth
            onClick={() => navigate('/')}
            className="mt-2"
          >
            {t('common.backToHome') || 'Về Trang chủ'}
          </Button>
        </Card>
      </div>
    </Page>
  );
};
