import React, { useMemo, useState } from 'react';
import { Header, Page, useNavigate } from 'zmp-ui';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TabItem, Tabs } from '@/components/ui/Tabs';
import { BankIcon, IconGradients, PlusIcon } from '@/components/ui/icons';
import { useSavings } from '@/hooks/use-savings';
import { useI18n } from '@/i18n';
import { TermDeposit } from '@/types/savings';
import { SavingsCard } from './components/SavingsCard';
import { SavingsFormModal } from './components/SavingsFormModal';
import { SavingsSettlementModal } from './components/SavingsSettlementModal';
import { SavingsSkeleton } from './components/SavingsSkeleton';

type SavingsTabKey = 'all' | 'ACTIVE' | 'DUE_SOON' | 'SETTLED';

const SavingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, formatCurrency } = useI18n();

  // Active filter tab
  const [activeTab, setActiveTab] = useState<SavingsTabKey>('all');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingDeposit, setEditingDeposit] = useState<TermDeposit | null>(null);
  const [settlingDeposit, setSettlingDeposit] = useState<TermDeposit | null>(null);

  // TanStack Query
  const savingsQuery = useSavings({
    page: 1,
    limit: 100,
  });

  const termDeposits = savingsQuery.data?.data || [];
  const summary = savingsQuery.data?.summary;

  // Filtered deposits based on selected tab
  const filteredDeposits = useMemo(() => {
    switch (activeTab) {
      case 'ACTIVE':
        return termDeposits.filter((d) => d.status === 'ACTIVE');
      case 'DUE_SOON':
        return termDeposits.filter((d) => d.status === 'ACTIVE' && d.isDueSoon);
      case 'SETTLED':
        return termDeposits.filter(
          (d) => d.status === 'SETTLED' || d.status === 'EARLY_WITHDRAWN',
        );
      case 'all':
      default:
        return termDeposits;
    }
  }, [termDeposits, activeTab]);

  // Tab definitions
  const tabs = useMemo<TabItem[]>(
    () => [
      { key: 'all', label: t('savings.tabAll') || 'Tất cả' },
      { key: 'ACTIVE', label: t('savings.tabActive') || 'Đang gửi' },
      {
        key: 'DUE_SOON',
        label:
          summary?.dueSoonCount && summary.dueSoonCount > 0
            ? `${t('savings.tabDueSoon') || 'Sắp đến hạn'} (${summary.dueSoonCount})`
            : t('savings.tabDueSoon') || 'Sắp đến hạn',
      },
      { key: 'SETTLED', label: t('savings.tabSettled') || 'Đã tất toán' },
    ],
    [t, summary?.dueSoonCount],
  );

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header
        title={t('savings.title') || 'Sổ Tiết Kiệm & Tích Lũy'}
        showBackIcon={true}
        onBackClick={() => navigate('/')}
      />
      <IconGradients />

      <main className="mx-auto mt-2 flex w-full max-w-lg flex-col gap-4 pb-12">
        {/* Executive Portfolio Banner */}
        <Card className="relative overflow-hidden p-5 shadow-clay-raised border border-clay-highlight/40">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-clay-primary/10 blur-xl pointer-events-none" />
          <div className="absolute -bottom-8 right-12 h-24 w-24 rounded-full bg-clay-primary-soft/10 blur-lg pointer-events-none" />

          <div className="relative flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-clay-text-muted/15">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-clay-primary/15 text-clay-primary flex items-center justify-center shadow-clay-pressed">
                  <BankIcon size={18} />
                </div>
                <span className="font-baloo font-bold text-xs uppercase tracking-wider text-clay-text-muted">
                  {t('savings.summaryTitle')}
                </span>
              </div>
              {summary && summary.dueSoonCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-clay-warning/20 text-clay-warning border border-clay-warning/40 shadow-clay-pressed animate-pulse">
                  🔔 {t('savings.dueSoonCount', { count: summary.dueSoonCount })}
                </span>
              )}
            </div>

            <div>
              <p className="text-[11px] font-nunito text-clay-text-muted font-medium">
                {t('savings.totalPrincipal')}
              </p>
              <p className="font-baloo font-extrabold text-2xl sm:text-3xl text-clay-primary tracking-tight mt-0.5">
                {formatCurrency(Number(summary?.totalPrincipal || 0), 'VND')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="flex flex-col p-2.5 rounded-clay-sm bg-clay-bg/70 shadow-clay-pressed border border-clay-highlight/20">
                <span className="text-[10px] text-clay-text-muted font-medium">{t('savings.totalAccrued')}</span>
                <span className="font-baloo font-bold text-sm text-clay-income truncate mt-0.5">
                  +{formatCurrency(Number(summary?.totalAccruedInterest || 0), 'VND')}
                </span>
              </div>
              <div className="flex flex-col p-2.5 rounded-clay-sm bg-clay-bg/70 shadow-clay-pressed border border-clay-highlight/20">
                <span className="text-[10px] text-clay-text-muted font-medium">{t('savings.totalEstimated')}</span>
                <span className="font-baloo font-bold text-sm text-clay-primary truncate mt-0.5">
                  +{formatCurrency(Number(summary?.totalEstimatedInterest || 0), 'VND')}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Action Header & Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <div>
            <h1 className="clay-title-h2">{t('savings.title') || 'Sổ Tiết Kiệm & Tích Lũy'}</h1>
            <p className="clay-caption">
              {t('savings.activeCount', { count: summary?.activeCount || 0 })}
            </p>
          </div>
          <Button
            variant="primary"
            shape="pill"
            className="gap-2 px-4 text-sm font-bold self-start sm:self-auto shadow-clay-raised"
            onClick={() => {
              setEditingDeposit(null);
              setIsCreateOpen(true);
            }}
          >
            <PlusIcon size={18} /> {t('savings.openNew')}
          </Button>
        </div>

        {/* Segmented Filter Tabs */}
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(tabId) => setActiveTab(tabId as SavingsTabKey)}
        />

        {/* Loading State with Clay Skeletons */}
        {savingsQuery.isLoading && (
          <div className="flex flex-col gap-4" aria-label={t('common.loading') || 'Đang tải...'}>
            {Array.from({ length: 3 }, (_, index) => (
              <SavingsSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Error State */}
        {savingsQuery.isError && (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-clay-expense shadow-clay-pressed font-bold text-xl">
              !
            </div>
            <div>
              <h2 className="clay-title-h3">{t('common.loadFailed') || 'Không thể tải dữ liệu'}</h2>
              <p className="clay-caption mt-1">
                {savingsQuery.error instanceof Error
                  ? savingsQuery.error.message
                  : t('common.connectionFailed') || 'Vui lòng kiểm tra lại kết nối mạng.'}
              </p>
            </div>
            <Button
              variant="secondary"
              className="text-sm"
              onClick={() => savingsQuery.refetch()}
            >
              {t('common.retry') || 'Thử lại'}
            </Button>
          </Card>
        )}

        {/* Empty State */}
        {!savingsQuery.isLoading && !savingsQuery.isError && filteredDeposits.length === 0 && (
          <Card className="flex flex-col items-center gap-3 py-9 text-center">
            <div className="rounded-clay-lg bg-clay-primary/15 p-4 text-clay-primary shadow-clay-pressed">
              <BankIcon size={42} />
            </div>
            <div>
              <h3 className="clay-title-h3">{t('savings.empty')}</h3>
              <p className="clay-caption mt-1 max-w-xs">{t('savings.emptyHint')}</p>
            </div>
            <Button
              variant="primary"
              shape="pill"
              className="gap-2 text-sm shadow-clay-raised"
              onClick={() => {
                setEditingDeposit(null);
                setIsCreateOpen(true);
              }}
            >
              <PlusIcon size={18} /> {t('savings.openNew')}
            </Button>
          </Card>
        )}

        {/* Term Deposits List */}
        {!savingsQuery.isLoading && !savingsQuery.isError && filteredDeposits.length > 0 && (
          <div className="flex flex-col gap-4">
            {filteredDeposits.map((dep) => (
              <SavingsCard
                key={dep.id}
                deposit={dep}
                onEdit={(d) => {
                  setEditingDeposit(d);
                  setIsCreateOpen(true);
                }}
                onSettle={(d) => setSettlingDeposit(d)}
              />
            ))}
          </div>
        )}
      </main>

      {/* Modal Mở / Chỉnh sửa sổ tiết kiệm */}
      <SavingsFormModal
        isOpen={isCreateOpen}
        deposit={editingDeposit || undefined}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingDeposit(null);
        }}
        onSuccess={() => {
          savingsQuery.refetch();
        }}
      />

      {/* Modal Tất toán / Rút sổ tiết kiệm */}
      <SavingsSettlementModal
        isOpen={Boolean(settlingDeposit)}
        deposit={settlingDeposit}
        onClose={() => setSettlingDeposit(null)}
        onSuccess={() => {
          savingsQuery.refetch();
        }}
      />
    </Page>
  );
};

export default SavingsPage;
