import React, { useState } from "react";
import { Header, Page, useNavigate } from "zmp-ui";
import { useDebts } from "@/hooks/use-debts";
import { useI18n } from "@/i18n";
import { DebtCard } from "./components/DebtCard";
import { DebtModal } from "./components/DebtModal";
import { DebtSkeleton } from "./components/DebtSkeleton";
import { NetWorthWidget } from "@/components/shared/NetWorthWidget";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import {
  AlertTriangleIcon,
  ChartBarIcon,
  DebtIcon,
  IconGradients,
  PlusIcon,
} from "@/components/ui/icons";
import { PERMISSIONS } from "@/common/constants";
import { PermissionGate } from "@/components/shared/PermissionGate";
import { getErrorMessage } from "@/lib/error-message";
import { DebtType } from "@/types/debt";

const DebtsPage: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useI18n();

  // Tab filter: "all" | "DEBT_PAYABLE" | "LOAN_RECEIVABLE"
  const [activeTab, setActiveTab] = useState<string>("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "simulator">("create");

  // Debts Query
  const debtsQuery = useDebts({
    type: activeTab === "all" ? undefined : (activeTab as DebtType),
    isArchived: false,
    page: 1,
    limit: 50,
  });

  const debtsList = Array.isArray(debtsQuery.data?.data)
    ? debtsQuery.data.data
    : Array.isArray(debtsQuery.data?.items)
    ? debtsQuery.data.items
    : [];

  const handleOpenCreate = () => {
    setModalMode("create");
    setIsModalOpen(true);
  };

  const handleOpenSimulator = () => {
    setModalMode("simulator");
    setIsModalOpen(true);
  };

  return (
    <Page className="page flex flex-col justify-start overflow-y-auto">
      <Header
        title={t("debts.title")}
        showBackIcon={true}
        onBackClick={() => navigate("/")}
      />
      <IconGradients />

      <main className="mx-auto mt-2 flex w-full max-w-lg flex-col gap-4 pb-12">
        {/* Executive Summary Widget */}
        <NetWorthWidget clickable={false} />

        {/* Action Header & Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <div>
            <h1 className="clay-title-h2">{t("debts.title")}</h1>
            <p className="clay-caption">{t("debts.subtitle")}</p>
          </div>
          <div className="flex items-center gap-2">
            <PermissionGate permission={PERMISSIONS.DEBT_CREATE}>
              <Button
                variant="primary"
                shape="pill"
                onClick={handleOpenCreate}
                className="gap-1.5 px-3.5 py-2 text-xs sm:text-sm shadow-clay-raised"
              >
                <PlusIcon size={16} /> {t("debts.createDebtBtn")}
              </Button>
            </PermissionGate>
            <Button
              variant="secondary"
              shape="pill"
              onClick={handleOpenSimulator}
              className="gap-1.5 px-3.5 py-2 text-xs sm:text-sm bg-clay-surface"
            >
              <ChartBarIcon size={16} /> {t("debts.simulatorBtn")}
            </Button>
          </div>
        </div>

        {/* Filter Tabs Card */}
        <Card className="p-2.5">
          <Tabs
            tabs={[
              { key: "all", label: t("debts.tabs.all") },
              { key: "DEBT_PAYABLE", label: t("debts.tabs.payable") },
              { key: "LOAN_RECEIVABLE", label: t("debts.tabs.receivable") },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />
        </Card>

        {/* Debts List & States */}
        {debtsQuery.isLoading ? (
          <div className="flex flex-col gap-3.5" aria-label="Loading debts">
            {[1, 2, 3].map((n) => (
              <DebtSkeleton key={n} />
            ))}
          </div>
        ) : debtsQuery.isError ? (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-clay bg-clay-expense/15 text-clay-expense shadow-clay-pressed">
              <AlertTriangleIcon size={28} />
            </div>
            <div>
              <h2 className="clay-title-h3">{t("common.error")}</h2>
              <p className="clay-caption mt-1">
                {getErrorMessage(debtsQuery.error, t("debts.loadFailed"))}
              </p>
            </div>
            <Button variant="secondary" className="text-sm" onClick={() => debtsQuery.refetch()}>
              {t("common.retry")}
            </Button>
          </Card>
        ) : debtsList.length === 0 ? (
          <Card className="flex flex-col items-center gap-3.5 py-9 text-center">
            <div className="w-16 h-16 rounded-full bg-clay-primary/10 text-clay-primary flex items-center justify-center shadow-clay-pressed">
              <DebtIcon size={32} />
            </div>
            <div>
              <h2 className="clay-title-h3">{t("debts.empty.title")}</h2>
              <p className="clay-caption mt-1 max-w-xs">{t("debts.empty.desc")}</p>
            </div>
            <Button
              variant="primary"
              shape="pill"
              onClick={handleOpenCreate}
              className="mt-2 text-xs sm:text-sm gap-1.5"
            >
              <PlusIcon size={16} /> {t("debts.createDebtBtn")}
            </Button>
          </Card>
        ) : (
          <div className="flex flex-col gap-3.5">
            {debtsList.map((debt) => (
              <DebtCard key={debt.id} debt={debt} />
            ))}
          </div>
        )}
      </main>

      {/* Create / Simulator Modal */}
      <DebtModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialMode={modalMode}
      />
    </Page>
  );
};

export default DebtsPage;
