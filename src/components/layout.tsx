import React, { useEffect } from "react";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
} from "zmp-ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/stores/auth-store";
import { authService } from "@/services/auth.service";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { DocumentTitle } from "@/components/shared/DocumentTitle";
import { ThemeControl } from "@/components/shared/ThemeControl";
import { applyTheme, useThemeStore } from "@/stores/theme-store";
import { I18nProvider } from "@/i18n";
import { LanguageSwitcher } from "@/components/language-switcher/LanguageSwitcher";
import { NotificationShortcut } from "@/components/shared/NotificationShortcut";

import HomePage from "@/pages/index";
import StyleGuidePage from "@/pages/style-guide";
import LoginPage from "@/pages/auth/login";
import RegisterPage from "@/pages/auth/register";
import ForgotPasswordPage from "@/pages/auth/forgot-password";
import ResetPasswordPage from "@/pages/auth/reset-password";
import ProfilePage from "@/pages/profile/index";
import WalletsPage from "@/pages/wallets/index";
import WalletDetailPage from "@/pages/wallets/detail";
import CategoriesPage from "@/pages/categories/index";
import TransactionsPage from "@/pages/transactions/index";
import TransfersPage from "@/pages/transfers/index";
import BudgetsPage from "@/pages/budgets/index";
import BudgetDetailPage from "@/pages/budgets/detail";
import SavingGoalsPage from "@/pages/saving-goals/index";
import SavingGoalDetailPage from "@/pages/saving-goals/detail";
import ReportsPage from "@/pages/reports/index";
import NotificationsPage from "@/pages/notifications/index";
import AIAssistantPage from "@/pages/ai-assistant/index";
import ForecastPage from "@/pages/forecast/index";
import SimulationsPage from "@/pages/simulations/index";
import AnomaliesPage from "@/pages/anomalies/index";
import SubscriptionsPage from "@/pages/subscriptions/index";
import QueryPage from "@/pages/query/index";
import RecurringTransactionsPage from "@/pages/recurring-transactions/index";

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setAuth, clearAuth, setInitialized } = useAuthStore();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const response = await authService.getMe();
        if (response.success && response.data) {
          // Access tokens are primarily managed via HTTP-only cookies in development/production
          setAuth(response.data, "", "");
        } else {
          clearAuth();
        }
      } catch (error) {
        clearAuth();
      } finally {
        setInitialized(true);
      }
    };

    initAuth();
  }, [setAuth, clearAuth, setInitialized]);

  return <>{children}</>;
};

const Layout = () => {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <I18nProvider>
      <App theme={theme}>
        <QueryClientProvider client={queryClient}>
          <SnackbarProvider>
            <ZMPRouter>
              <DocumentTitle />
              <div className="finwise-header-controls fixed z-[1001] flex items-center gap-2">
                <NotificationShortcut />
                <ThemeControl />
                <LanguageSwitcher />
              </div>
              <AuthInitializer>
                <AnimationRoutes>
                  {/* Public Auth Routes */}
                  <Route path="/login" element={<LoginPage />}></Route>
                  <Route path="/register" element={<RegisterPage />}></Route>
                  <Route path="/forgot-password" element={<ForgotPasswordPage />}></Route>
                  <Route path="/reset-password" element={<ResetPasswordPage />}></Route>

                  {/* Private Protected Routes */}
                  <Route path="/" element={<AuthGuard><HomePage /></AuthGuard>}></Route>
                  <Route path="/profile" element={<AuthGuard><ProfilePage /></AuthGuard>}></Route>
                  <Route path="/wallets" element={<AuthGuard><WalletsPage /></AuthGuard>}></Route>
                  <Route path="/wallets/:id" element={<AuthGuard><WalletDetailPage /></AuthGuard>}></Route>
                  <Route path="/categories" element={<AuthGuard><CategoriesPage /></AuthGuard>}></Route>
                  <Route path="/transactions" element={<AuthGuard><TransactionsPage /></AuthGuard>}></Route>
                  <Route path="/transfers" element={<AuthGuard><TransfersPage /></AuthGuard>}></Route>
                  <Route path="/budgets" element={<AuthGuard><BudgetsPage /></AuthGuard>}></Route>
                  <Route path="/budgets/:id" element={<AuthGuard><BudgetDetailPage /></AuthGuard>}></Route>
                  <Route path="/saving-goals" element={<AuthGuard><SavingGoalsPage /></AuthGuard>}></Route>
                  <Route path="/saving-goals/:id" element={<AuthGuard><SavingGoalDetailPage /></AuthGuard>}></Route>
                  <Route path="/reports" element={<AuthGuard><ReportsPage /></AuthGuard>}></Route>
                  <Route path="/forecast" element={<AuthGuard><ForecastPage /></AuthGuard>}></Route>
                  <Route path="/simulations" element={<AuthGuard><SimulationsPage /></AuthGuard>}></Route>
                  <Route path="/anomalies" element={<AuthGuard><AnomaliesPage /></AuthGuard>}></Route>
                  <Route path="/subscriptions" element={<AuthGuard><SubscriptionsPage /></AuthGuard>}></Route>
                  <Route path="/recurring-transactions" element={<AuthGuard><RecurringTransactionsPage /></AuthGuard>}></Route>
                  <Route path="/query" element={<AuthGuard><QueryPage /></AuthGuard>}></Route>
                  <Route path="/notifications" element={<AuthGuard><NotificationsPage /></AuthGuard>}></Route>
                  <Route path="/ai-assistant" element={<AuthGuard><AIAssistantPage /></AuthGuard>}></Route>
                  <Route path="/style-guide" element={<AuthGuard><StyleGuidePage /></AuthGuard>}></Route>
                </AnimationRoutes>
              </AuthInitializer>
            </ZMPRouter>
          </SnackbarProvider>
        </QueryClientProvider>
      </App>
    </I18nProvider>
  );
};
export default Layout;
