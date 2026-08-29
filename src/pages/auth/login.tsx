import React from "react";
import { Page } from "zmp-ui";
import {
  IconGradients,
  WalletIcon,
  ReportIcon,
  AIAssistantIcon,
} from "@/components/ui/icons";
import { useZaloLogin } from "@/hooks/use-zalo-login";
import { useI18n } from "@/i18n";

const LoginPage: React.FC = () => {
  const { handleZaloLogin, isLoading } = useZaloLogin();
  const { t } = useI18n();

  const features = [
    {
      Icon: WalletIcon,
      label: t("auth.login.feature.wallet"),
    },
    {
      Icon: ReportIcon,
      label: t("auth.login.feature.report"),
    },
    {
      Icon: AIAssistantIcon,
      label: t("auth.login.feature.ai"),
    },
  ];

  return (
    <Page className="page flex flex-col items-center justify-between py-12 px-6">
      <IconGradients />

      {/* Top: Logo + branding */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8 w-full max-w-sm">
        <div className="flex flex-col items-center gap-4">
          {/* App icon with Claymorphism */}
          <div className="flex h-20 w-20 items-center justify-center rounded-clay-lg bg-clay-primary text-clay-on-primary shadow-clay-hover border border-clay-highlight/30">
            <WalletIcon size={40} />
          </div>
          <div className="text-center space-y-1">
            <h1 className="clay-title-h1 text-clay-primary">FinWise</h1>
            <p className="clay-caption">{t("auth.login.subtitle")}</p>
          </div>
        </div>

        {/* Feature highlights with Claymorphic icons */}
        <div className="w-full grid grid-cols-3 gap-3">
          {features.map(({ Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-2 rounded-clay border border-clay-highlight/40 bg-clay-surface p-3 text-center shadow-clay-raised backdrop-blur-sm transition-all duration-200 ease-in-out hover:shadow-clay-hover hover:-translate-y-0.5"
            >
              <div className="flex h-10 w-10 items-center justify-center">
                <Icon size={28} />
              </div>
              <span className="font-nunito text-xs font-semibold text-clay-text-muted leading-tight">
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom: Login button */}
      <div className="w-full max-w-sm flex flex-col gap-3">
        <button
          id="btn-zalo-login"
          type="button"
          onClick={handleZaloLogin}
          disabled={isLoading}
          className="relative flex w-full items-center justify-center gap-3 rounded-clay bg-[#0068FF] px-6 py-4 font-nunito text-base font-bold text-white shadow-clay-raised transition-all duration-200 ease-in-out hover:-translate-y-0.5 hover:shadow-clay-hover active:translate-y-0 active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? (
            <>
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              <span>{t("auth.zalo.loggingIn")}</span>
            </>
          ) : (
            <>
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <rect width="24" height="24" rx="6" fill="white" />
                <text x="3" y="18" fontSize="14" fontWeight="bold" fill="#0068FF">
                  Z
                </text>
              </svg>
              <span>{t("auth.zalo.loginButton")}</span>
            </>
          )}
        </button>

        <p className="text-center font-nunito text-xs text-clay-text-muted px-4">
          {t("auth.zalo.termsNote")}
        </p>
      </div>
    </Page>
  );
};

export default LoginPage;

