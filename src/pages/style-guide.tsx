import React, { useState } from "react";
import { Page, Header, useNavigate } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { IconWrapper } from "@/components/ui/IconWrapper";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Slider } from "@/components/ui/Slider";
import {
  IconGradients,
  HomeIcon,
  WalletIcon,
  TransactionIcon,
  TransferIcon,
  BudgetIcon,
  SavingGoalIcon,
  ReportIcon,
  AIAssistantIcon,
  NotificationIcon,
  UserIcon,
  PlusIcon,
  FoodIcon,
} from "@/components/ui/icons";
import { Logo } from "@/components/logo";
import { useI18n } from "@/i18n";

function getNumberSeparators(locale: string): { group: string; decimal: string } {
  const parts = new Intl.NumberFormat(locale).formatToParts(1234.5);
  return {
    group: parts.find((part) => part.type === "group")?.value || ",",
    decimal: parts.find((part) => part.type === "decimal")?.value || ".",
  };
}

function formatAmountInput(value: string, locale: string): string {
  if (!value) return "";

  const [integerPart, decimalPart] = value.split(".");
  const { group, decimal } = getNumberSeparators(locale);
  const groupedInteger = (integerPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, group);

  return `${groupedInteger}${decimalPart !== undefined ? `${decimal}${decimalPart}` : ""}`;
}

function parseAmountInput(value: string, locale: string): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return "";

  const { group, decimal } = getNumberSeparators(locale);
  let integerDisplay = trimmedValue;
  let decimalDisplay: string | undefined;

  if (trimmedValue.includes(decimal)) {
    const localeNormalized = trimmedValue.split(group).join("");
    [integerDisplay, decimalDisplay] = localeNormalized.split(decimal, 2);
  } else if (/^\d+[.,]\d{0,2}$/.test(trimmedValue)) {
    const separatorIndex = Math.max(trimmedValue.lastIndexOf("."), trimmedValue.lastIndexOf(","));
    integerDisplay = trimmedValue.slice(0, separatorIndex);
    decimalDisplay = trimmedValue.slice(separatorIndex + 1);
  } else {
    integerDisplay = trimmedValue.split(group).join("");
  }

  const integerDigits = integerDisplay.replace(/\D/g, "").slice(0, 16);
  if (!integerDigits && decimalDisplay === undefined) return "";

  const normalizedInteger = integerDigits.replace(/^0+(?=\d)/, "") || "0";
  const decimalDigits = decimalDisplay?.replace(/\D/g, "").slice(0, 2);

  return `${normalizedInteger}${decimalDisplay !== undefined ? `.${decimalDigits}` : ""}`;
}

const StyleGuidePage: React.FC = () => {
  const navigate = useNavigate();
  const { t, intlLocale } = useI18n();
  // State for interactive tab component
  const [activeTab, setActiveTab] = useState("tab-1");
  const tabItems = [
    { key: "tab-1", label: t("styleGuide.tabs.overview") },
    { key: "tab-2", label: t("styleGuide.tabs.income") },
    { key: "tab-3", label: t("styleGuide.tabs.expense") },
  ];

  // State for Modal component
  const [isModalOpen, setIsModalOpen] = useState(false);

  // State for interactive progress bar values
  const [progressVal, setProgressVal] = useState(65);

  // Normalized amount values; formatting follows the active locale.
  const [amountValue, setAmountValue] = useState("");
  const [modalAmountValue, setModalAmountValue] = useState("");

  // Options for select component
  const selectOptions = [
    { value: "vnd", label: t("styleGuide.currencies.vnd") },
    { value: "usd", label: t("styleGuide.currencies.usd") },
    { value: "eur", label: t("styleGuide.currencies.eur") },
  ];

  return (
    <Page className="page">
      <Header title={t("styleGuide.header")} showBackIcon={true} onBackClick={() => navigate("/")} />
      
      {/* Load SVG Gradients for Claymorphism Icons */}
      <IconGradients />

      <div className="flex flex-col gap-8 mt-4 pb-20">
        
        {/* Intro */}
        <div className="text-center px-4">
          <h1 className="clay-title-h1 text-clay-primary">{t("styleGuide.title")}</h1>
          <p className="clay-caption mt-1">
            {t("styleGuide.subtitle")}
          </p>
        </div>

        {/* Section: Bảng màu & Typography */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.typographyColors")}</h2>
          
          {/* Typography */}
          <div className="flex flex-col gap-3 mb-6">
            <h3 className="clay-title-h3 text-clay-text/60 mb-1">{t("styleGuide.typographyScale")}</h3>
            <div>
              <span className="text-xs text-clay-text-muted">{t("styleGuide.typeH1")}</span>
              <h1 className="clay-title-h1">{t("styleGuide.sampleWelcome")}</h1>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">{t("styleGuide.typeH2")}</span>
              <h2 className="clay-title-h2">{t("styleGuide.sampleWallet")}</h2>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">{t("styleGuide.typeH3")}</span>
              <h3 className="clay-title-h3">{t("styleGuide.sampleCategory")}</h3>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">{t("styleGuide.typeBody")}</span>
              <p className="clay-body">{t("styleGuide.sampleBody")}</p>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">{t("styleGuide.typeCaption")}</span>
              <p className="clay-caption">{t("styleGuide.sampleCaption")}</p>
            </div>
          </div>

          {/* Color Palette */}
          <div>
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">{t("styleGuide.semanticColors")}</h3>
            <p className="clay-caption mb-3">{t("styleGuide.semanticHint")}</p>
            <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
              <div className="bg-clay-bg text-clay-text p-3 rounded-clay-sm border border-clay-border">{t("styleGuide.appBackground")}</div>
              <div className="bg-clay-surface text-clay-text p-3 rounded-clay-sm border border-clay-highlight/60 shadow-clay-pressed">{t("styleGuide.cardInput")}</div>
              <div className="bg-clay-primary text-clay-on-primary p-3 rounded-clay-sm">{t("styleGuide.primary")}</div>
              <div className="bg-clay-primary-dark text-clay-on-primary p-3 rounded-clay-sm">{t("styleGuide.primaryStrong")}</div>
              <div className="bg-clay-income text-clay-on-status p-3 rounded-clay-sm">{t("styleGuide.incomeSuccess")}</div>
              <div className="bg-clay-expense text-clay-on-status p-3 rounded-clay-sm">{t("styleGuide.expenseError")}</div>
              <div className="bg-clay-warning text-clay-on-status p-3 rounded-clay-sm">{t("styleGuide.warning")}</div>
              <div className="bg-clay-info text-clay-on-status p-3 rounded-clay-sm">{t("styleGuide.info")}</div>
            </div>
          </div>
        </Card>

        {/* Section: Buttons */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.buttons")}</h2>
          <p className="clay-caption mb-4">{t("styleGuide.buttonHint")}</p>
          
          <div className="flex flex-col gap-4">
            {/* Primary Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">{t("styleGuide.primaryVariant")}</span>
              <Button variant="primary">{t("styleGuide.primaryButton")}</Button>
              <Button variant="primary" shape="pill">{t("styleGuide.pillButton")}</Button>
              <Button variant="primary" disabled>{t("styleGuide.disabled")}</Button>
            </div>

            {/* Secondary Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">{t("styleGuide.secondaryVariant")}</span>
              <Button variant="secondary">{t("styleGuide.secondaryButton")}</Button>
              <Button variant="secondary" shape="pill">{t("styleGuide.pillShape")}</Button>
              <Button variant="secondary" disabled>{t("styleGuide.disabled")}</Button>
            </div>

            {/* Ghost Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">{t("styleGuide.ghostVariant")}</span>
              <Button variant="ghost">{t("styleGuide.skip")}</Button>
              <Button variant="ghost" disabled>{t("styleGuide.disabled")}</Button>
            </div>

            {/* Full Width Button */}
            <div className="mt-2">
              <Button variant="primary" fullWidth>{t("styleGuide.fullWidth")}</Button>
            </div>
          </div>
        </Card>

        {/* Section: Cards */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.cards")}</h2>
          <div className="flex flex-col gap-4">
            <Card className="bg-clay-surface p-4 border border-clay-highlight/50">
              <h4 className="font-baloo font-bold text-clay-text">{t("styleGuide.raisedCard")}</h4>
              <p className="text-sm text-clay-text-muted">{t("styleGuide.raisedCardHint")}</p>
            </Card>

            <Card hoverable className="p-4">
              <h4 className="font-baloo font-bold text-clay-primary">{t("styleGuide.hoverableCard")}</h4>
              <p className="text-sm text-clay-text-muted">{t("styleGuide.hoverableCardHint")}</p>
            </Card>
          </div>
        </Card>

        {/* Section: Inputs & Selects */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.inputs")}</h2>
          <p className="clay-caption mb-4">{t("styleGuide.inputHint")}</p>
          
          <div className="flex flex-col gap-4">
            {/* TextInput */}
            <Input
              label={t("styleGuide.amount")}
              placeholder={t("styleGuide.amountPlaceholder")}
              inputMode="decimal"
              className="text-right font-semibold tabular-nums"
              value={formatAmountInput(amountValue, intlLocale)}
              onChange={(event) => setAmountValue(parseAmountInput(event.target.value, intlLocale))}
            />
            
            {/* TextInput with error */}
            <Input
              label={t("styleGuide.note")}
              placeholder={t("styleGuide.notePlaceholder")}
              error={t("styleGuide.noteError")}
              defaultValue=""
            />

            {/* Select Dropdown */}
            <Select
              label={t("styleGuide.currency")}
              options={selectOptions}
              defaultValue="vnd"
            />

            {/* Disabled Input */}
            <Input
              label={t("styleGuide.linkedAccount")}
              value="ZaloPay - 0987******"
              disabled
            />
          </div>
        </Card>

        {/* Section: Badges & Icon Wrappers */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.badges")}</h2>
          
          {/* Badges */}
          <div className="mb-6">
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">{t("styleGuide.badgeTypes")}</h3>
            <div className="flex flex-wrap gap-2">
              <Badge type="primary">{t("styleGuide.system")}</Badge>
              <Badge type="income">{t("styleGuide.income")}</Badge>
              <Badge type="expense">{t("styleGuide.expense")}</Badge>
              <Badge type="warning">{t("styleGuide.overLimit")}</Badge>
              <Badge type="info">{t("styleGuide.news")}</Badge>
            </div>
          </div>

          {/* Icon Wrappers */}
          <div>
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">{t("styleGuide.iconWrappers")}</h3>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <IconWrapper type="income" size="sm">
                  <SavingGoalIcon size={18} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">{t("styleGuide.smallIncome")}</span>
              </div>
              <div className="flex items-center gap-4">
                <IconWrapper type="expense" size="md">
                  <FoodIcon size={24} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">{t("styleGuide.mediumExpense")}</span>
              </div>
              <div className="flex items-center gap-4">
                <IconWrapper type="primary" size="lg">
                  <AIAssistantIcon size={32} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">{t("styleGuide.largePrimary")}</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Section: Avatar */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.avatar")}</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-end gap-2">
              <Avatar size="sm" />
              <Avatar size="md" />
              <Avatar size="lg" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-clay-text">{t("styleGuide.roundedAvatar")}</span>
              <span className="clay-caption">{t("styleGuide.avatarHint")}</span>
            </div>
          </div>
        </Card>

        {/* Section: Tabs */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.tabsSection")}</h2>
          <p className="clay-caption mb-3">{t("styleGuide.tabsHint")}</p>
          <Tabs
            tabs={tabItems}
            activeTab={activeTab}
            onChange={(key) => setActiveTab(key)}
          />
          <div className="mt-3 p-3 bg-clay-bg rounded-clay-sm text-center text-sm text-clay-text shadow-clay-pressed">
            {t("styleGuide.showing")} <span className="font-bold text-clay-primary">{tabItems.find((tab) => tab.key === activeTab)?.label}</span>
          </div>
        </Card>

        {/* Section: Progress Bar */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.progress")}</h2>
          <p className="clay-caption mb-4">{t("styleGuide.progressHint")}</p>
          
          <div className="flex flex-col gap-4">
            {/* Interactive Control */}
            <div className="mb-2 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 px-1">
                <label htmlFor="style-guide-progress" className="text-xs font-semibold text-clay-text">
                  {t("styleGuide.adjustProgress")}
                </label>
                <output
                  htmlFor="style-guide-progress"
                  className="w-12 text-right font-baloo text-base font-bold tabular-nums text-clay-primary"
                >
                  {progressVal}%
                </output>
              </div>
              <Slider
                id="style-guide-progress"
                min={0}
                max={100}
                step={5}
                value={progressVal}
                decreaseLabel={t("styleGuide.decreaseProgress")}
                increaseLabel={t("styleGuide.increaseProgress")}
                onValueChange={setProgressVal}
                aria-valuetext={`${progressVal}%`}
              />
            </div>

            {/* Variations */}
            <div className="flex flex-col gap-3">
              <div>
                <span className="text-xs text-clay-text-muted">{t("styleGuide.defaultBudget")}</span>
                <ProgressBar value={progressVal} type="primary" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">{t("styleGuide.saving")}</span>
                <ProgressBar value={progressVal} type="income" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">{t("styleGuide.spent")}</span>
                <ProgressBar value={progressVal} type="expense" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">{t("styleGuide.nearLimit")}</span>
                <ProgressBar value={progressVal} type="warning" />
              </div>
            </div>
          </div>
        </Card>

        {/* Section: Modal & Sheet */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.modal")}</h2>
          <div className="text-center py-2">
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              {t("styleGuide.openModal")}
            </Button>
          </div>

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title={t("styleGuide.addTransaction")}
            footer={
              <>
                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>{t("common.cancel")}</Button>
                <Button variant="primary" onClick={() => setIsModalOpen(false)}>{t("styleGuide.saveTransaction")}</Button>
              </>
            }
          >
            <div className="flex flex-col gap-4">
              <p className="text-sm text-clay-text-muted">
                {t("styleGuide.modalHint")}
              </p>
              <Input label={t("styleGuide.transactionName")} placeholder={t("styleGuide.namePlaceholder")} />
              <Input
                label={t("styleGuide.amount")}
                inputMode="decimal"
                placeholder={t("styleGuide.amountPlaceholder")}
                className="text-right font-semibold tabular-nums"
                value={formatAmountInput(modalAmountValue, intlLocale)}
                onChange={(event) => setModalAmountValue(parseAmountInput(event.target.value, intlLocale))}
              />
            </div>
          </Modal>
        </Card>

        {/* Section: App Logo & Brand Identity */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">FinWise Brand Logo</h2>
          <div className="flex items-center justify-around gap-4 p-4 bg-clay-bg rounded-clay-md border border-clay-text/5">
            <div className="flex flex-col items-center gap-2">
              <Logo size={40} alt="FinWise Logo Small" />
              <span className="text-xs text-clay-text-muted font-semibold">Small (40px)</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Logo size={56} alt="FinWise Logo Medium" />
              <span className="text-xs text-clay-text-muted font-semibold">Medium (56px)</span>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Logo size={72} alt="FinWise Logo Large" />
              <span className="text-xs text-clay-text-muted font-semibold">Large (72px)</span>
            </div>
          </div>
        </Card>

        {/* Section: 3D Icons List */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">{t("styleGuide.icons")}</h2>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <HomeIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.home")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <WalletIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.wallet")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <TransactionIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.transaction")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <TransferIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.transfer")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <BudgetIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.budget")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <SavingGoalIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.savings")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <ReportIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.report")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <AIAssistantIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.assistant")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <NotificationIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.notification")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <UserIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.account")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <PlusIcon size={28} className="text-clay-primary" />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.add")}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <FoodIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">{t("styleGuide.food")}</span>
            </div>
          </div>
        </Card>

      </div>
    </Page>
  );
};

export default StyleGuidePage;
