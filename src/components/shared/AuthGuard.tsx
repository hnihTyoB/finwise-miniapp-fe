import React, { useEffect } from "react";
import { useNavigate } from "zmp-ui";
import { useAuthStore } from "@/stores/auth-store";
import { useI18n } from "@/i18n";
import { Logo } from "@/components/logo";

export const AuthGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isGuest, isInitialized } = useAuthStore();
  const navigate = useNavigate();
  const { t } = useI18n();

  useEffect(() => {
    if (isInitialized && !isAuthenticated && !isGuest) {
      navigate("/login", { replace: true });
    }
  }, [isInitialized, isAuthenticated, isGuest, navigate]);

  if (!isInitialized) {
    return (
      <div className="page flex flex-col items-center justify-center min-h-screen gap-4">
        <Logo size={72} className="animate-pulse" alt="FinWise" />
        <p className="clay-caption animate-pulse text-clay-primary font-medium">{t("common.loading")}</p>
      </div>
    );
  }

  if (!isAuthenticated && !isGuest) {
    return null;
  }

  return <>{children}</>;
};
