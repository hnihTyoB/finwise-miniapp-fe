import React, { useEffect } from "react";
import {
  AnimationRoutes,
  App,
  Route,
  SnackbarProvider,
  ZMPRouter,
  useNavigate,
} from "zmp-ui";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { useAuthStore, GUEST_STORAGE_KEY } from "@/stores/auth-store";
import { useAccountStore } from "@/stores/account-store";
import { authService } from "@/services/auth.service";
import { safeStorage } from "@/lib/storage";
import { AuthGuard } from "@/components/shared/AuthGuard";
import { DocumentTitle } from "@/components/shared/DocumentTitle";
import { ThemeControl } from "@/components/shared/ThemeControl";
import { applyTheme, useThemeStore } from "@/stores/theme-store";
import { I18nProvider } from "@/i18n";
import { LanguageSwitcher } from "@/components/language-switcher/LanguageSwitcher";
import { NotificationShortcut } from "@/components/shared/NotificationShortcut";
import { NotificationRealtimeListener } from "@/components/shared/NotificationRealtimeListener";
import { AccountTransitionOverlay } from "@/components/auth/AccountTransitionOverlay";
import { GlobalAppNavigation } from "@/components/navigation/GlobalAppNavigation";
import { analytics } from "@/lib/analytics";

import { ErrorBoundary } from "@/components/ErrorBoundary";

import HomePage from "@/pages/index";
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
import RecurringTransactionsPage from "@/pages/recurring-transactions/index";

// Lazy-loaded routes for code splitting
const AIAssistantPage = React.lazy(() => import("@/pages/ai-assistant/index"));
const ForecastPage = React.lazy(() => import("@/pages/forecast/index"));
const SimulationsPage = React.lazy(() => import("@/pages/simulations/index"));
const AnomaliesPage = React.lazy(() => import("@/pages/anomalies/index"));
const QueryPage = React.lazy(() => import("@/pages/query/index"));
const StyleGuidePage = React.lazy(() => import("@/pages/style-guide"));
const RolesPage = React.lazy(() => import("@/pages/admin/roles/index"));
const AdminDashboardPage = React.lazy(() => import("@/pages/admin/index"));
const AdminUsersPage = React.lazy(() => import("@/pages/admin/users/index"));
const AdminUserDetailPage = React.lazy(() => import("@/pages/admin/users/detail"));
const AdminAuditLogsPage = React.lazy(() => import("@/pages/admin/audit-logs/index"));
const AdminSettingsPage = React.lazy(() => import("@/pages/admin/settings/index"));
const AdminNotificationsPage = React.lazy(() => import("@/pages/admin/notifications/index"));
const AdminAiPage = React.lazy(() => import("@/pages/admin/ai/index"));
const IntegrationsPage = React.lazy(() => import("@/pages/integrations/index"));
const StatementsPage = React.lazy(() => import("@/pages/statements/index"));
const DataManagementPage = React.lazy(() => import("@/pages/data-management/index"));
const AccountHandoverPage = React.lazy(() => import("@/pages/account-handover/index"));
const DebtsPage = React.lazy(() => import("@/pages/debts/index"));
const DebtDetailPage = React.lazy(() => import("@/pages/debts/detail"));
const SavingsPage = React.lazy(() => import("@/pages/savings/index"));
const NotFoundPage = React.lazy(() => import("@/pages/not-found/index"));

import { PermissionGate } from "@/components/shared/PermissionGate";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PERMISSIONS } from "@/common/constants";

const PageLoadingFallback: React.FC = () => (
  <div className="min-h-screen bg-clay-bg flex items-center justify-center p-4">
    <div className="w-10 h-10 rounded-full border-4 border-clay-primary/25 border-t-clay-primary animate-spin" />
  </div>
);

const SubscriptionsRedirect: React.FC = () => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate("/recurring-transactions", { replace: true });
  }, [navigate]);
  return null;
};

const AuthInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setAuth, setUser, clearAuth, setInitialized } = useAuthStore();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const isGuest = safeStorage.getItem(GUEST_STORAGE_KEY) === "true";
        const storedAccessToken = safeStorage.getItem("accessToken");
        const storedRefreshToken = safeStorage.getItem("refreshToken");

        // If in guest mode and no real token, maintain guest state and finish initializing
        if (isGuest && !storedAccessToken) {
          return;
        }

        // If no tokens exist in storage, user is not logged in
        if (!storedAccessToken && !storedRefreshToken) {
          clearAuth();
          return;
        }

        // Try getting current user profile with stored access token
        try {
          const response = await authService.getMe();
          if (response.success && response.data) {
            setUser(response.data);
            if (storedRefreshToken) {
              useAccountStore.getState().addOrUpdateAccount(response.data, storedRefreshToken);
            }
            return;
          }
        } catch {
          // If getMe failed (e.g. 401 token expired after 30 mins), attempt refresh with storedRefreshToken
          if (storedRefreshToken) {
            try {
              const refreshResponse = await authService.refresh({ refreshToken: storedRefreshToken });
              if (refreshResponse.success && refreshResponse.data) {
                const { accessToken: newAccess, refreshToken: newRefresh, user } = refreshResponse.data;
                const effectiveRefresh = newRefresh || storedRefreshToken;
                setAuth(user || undefined, newAccess, effectiveRefresh);

                if (!user) {
                  const meResponse = await authService.getMe();
                  if (meResponse.success && meResponse.data) {
                    setUser(meResponse.data);
                    useAccountStore.getState().addOrUpdateAccount(meResponse.data, effectiveRefresh);
                    return;
                  }
                } else {
                  useAccountStore.getState().addOrUpdateAccount(user, effectiveRefresh);
                  return;
                }
              }
            } catch {
              // Refresh token is expired (after 7 days) or invalid
              clearAuth();
              return;
            }
          }
          clearAuth();
        }
      } catch {
        clearAuth();
      } finally {
        setInitialized(true);
      }
    };

    initAuth();
  }, [clearAuth, setAuth, setUser, setInitialized]);

  return <>{children}</>;
};

export const Layout = () => {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    analytics.track("app_opened");
  }, []);

  return (
    <ErrorBoundary>
      <I18nProvider>
        <App>
          <QueryClientProvider client={queryClient}>
            <SnackbarProvider>
              <ZMPRouter>
                <DocumentTitle />
                <GlobalAppNavigation />
                <div className="finwise-header-controls fixed z-[1001] flex items-center gap-2">
                  <NotificationShortcut />
                  <ThemeControl />
                  <LanguageSwitcher />
                </div>
                <AuthInitializer>
                  <NotificationRealtimeListener />
                  <AccountTransitionOverlay />
                  <React.Suspense fallback={<PageLoadingFallback />}>
                    <AnimationRoutes>
                      {/* Public Auth Routes */}
                      <Route path="/login" element={<LoginPage />}></Route>
                      <Route path="/register" element={<RegisterPage />}></Route>
                      <Route path="/forgot-password" element={<ForgotPasswordPage />}></Route>
                      <Route path="/reset-password" element={<ResetPasswordPage />}></Route>

                      {/* Private Protected Routes */}
                      <Route path="/" element={<AuthGuard><HomePage /></AuthGuard>}></Route>
                      <Route path="/profile" element={<AuthGuard><ProfilePage /></AuthGuard>}></Route>
                      <Route path="/wallets" element={<AuthGuard><PermissionGate permission={PERMISSIONS.WALLET_READ} fallback={<AccessDenied />}><WalletsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/wallets/:id" element={<AuthGuard><PermissionGate permission={PERMISSIONS.WALLET_READ} fallback={<AccessDenied />}><WalletDetailPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/categories" element={<AuthGuard><PermissionGate permission={PERMISSIONS.CATEGORY_READ} fallback={<AccessDenied />}><CategoriesPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/transactions" element={<AuthGuard><PermissionGate permission={PERMISSIONS.TRANSACTION_READ} fallback={<AccessDenied />}><TransactionsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/transfers" element={<AuthGuard><PermissionGate permission={PERMISSIONS.TRANSFER_READ} fallback={<AccessDenied />}><TransfersPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/budgets" element={<AuthGuard><PermissionGate permission={PERMISSIONS.BUDGET_READ} fallback={<AccessDenied />}><BudgetsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/budgets/:id" element={<AuthGuard><PermissionGate permission={PERMISSIONS.BUDGET_READ} fallback={<AccessDenied />}><BudgetDetailPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/savings" element={<AuthGuard><SavingsPage /></AuthGuard>}></Route>
                      <Route path="/saving-goals" element={<AuthGuard><PermissionGate permission={PERMISSIONS.SAVING_GOAL_READ} fallback={<AccessDenied />}><SavingGoalsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/saving-goals/:id" element={<AuthGuard><PermissionGate permission={PERMISSIONS.SAVING_GOAL_READ} fallback={<AccessDenied />}><SavingGoalDetailPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/reports" element={<AuthGuard><PermissionGate permission={PERMISSIONS.REPORT_READ} fallback={<AccessDenied />}><ReportsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/statements" element={<AuthGuard><PermissionGate permission={PERMISSIONS.STATEMENT_READ} fallback={<AccessDenied />}><StatementsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/statements/jobs/:id" element={<AuthGuard><PermissionGate permission={PERMISSIONS.STATEMENT_READ} fallback={<AccessDenied />}><StatementsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/forecast" element={<AuthGuard><PermissionGate permission={PERMISSIONS.FORECAST_READ} fallback={<AccessDenied />}><ForecastPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/simulations" element={<AuthGuard><PermissionGate permission={PERMISSIONS.SIMULATION_READ} fallback={<AccessDenied />}><SimulationsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/anomalies" element={<AuthGuard><PermissionGate permission={PERMISSIONS.ANOMALY_READ} fallback={<AccessDenied />}><AnomaliesPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/debts" element={<AuthGuard><DebtsPage /></AuthGuard>}></Route>
                      <Route path="/debts/:id" element={<AuthGuard><DebtDetailPage /></AuthGuard>}></Route>
                      <Route path="/subscriptions" element={<SubscriptionsRedirect />}></Route>
                      <Route path="/recurring-transactions" element={<AuthGuard><PermissionGate permission={PERMISSIONS.RECURRING_TRANSACTION_READ} fallback={<AccessDenied />}><RecurringTransactionsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/query" element={<AuthGuard><PermissionGate permission={PERMISSIONS.QUERY_EXECUTE} fallback={<AccessDenied />}><QueryPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/notifications" element={<AuthGuard><PermissionGate permission={PERMISSIONS.NOTIFICATION_READ} fallback={<AccessDenied />}><NotificationsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/integrations" element={<AuthGuard><PermissionGate permissions={[PERMISSIONS.API_KEY_READ, PERMISSIONS.WEBHOOK_READ]} mode="any" fallback={<AccessDenied />}><IntegrationsPage /></PermissionGate></AuthGuard>}></Route>
                      {/* Admin Control Center Routes */}
                      <Route path="/admin" element={<AuthGuard><PermissionGate permission={PERMISSIONS.USER_READ} fallback={<AccessDenied />}><AdminDashboardPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/users" element={<AuthGuard><PermissionGate permission={PERMISSIONS.USER_READ} fallback={<AccessDenied />}><AdminUsersPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/users/:id" element={<AuthGuard><PermissionGate permission={PERMISSIONS.USER_READ} fallback={<AccessDenied />}><AdminUserDetailPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/audit-logs" element={<AuthGuard><PermissionGate permission={PERMISSIONS.AUDIT_LOG_READ} fallback={<AccessDenied />}><AdminAuditLogsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/settings" element={<AuthGuard><PermissionGate permission={PERMISSIONS.SYSTEM_CONFIG_READ} fallback={<AccessDenied />}><AdminSettingsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/notifications" element={<AuthGuard><PermissionGate permission={PERMISSIONS.NOTIFICATION_ADMIN_READ} fallback={<AccessDenied />}><AdminNotificationsPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/ai" element={<AuthGuard><PermissionGate permission={PERMISSIONS.AI_ADMIN_READ} fallback={<AccessDenied />}><AdminAiPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/roles" element={<AuthGuard><PermissionGate permission={PERMISSIONS.ROLE_READ} fallback={<AccessDenied />}><RolesPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/admin/roles" element={<AuthGuard><PermissionGate permission={PERMISSIONS.ROLE_READ} fallback={<AccessDenied />}><RolesPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/ai-assistant" element={<AuthGuard><PermissionGate permission={PERMISSIONS.AI_ASSISTANT_USE} fallback={<AccessDenied />}><AIAssistantPage /></PermissionGate></AuthGuard>}></Route>
                      <Route path="/style-guide" element={<AuthGuard><StyleGuidePage /></AuthGuard>}></Route>
                      <Route path="/data-management" element={<AuthGuard><DataManagementPage /></AuthGuard>}></Route>
                      <Route path="/account-handover" element={<AuthGuard><AccountHandoverPage /></AuthGuard>}></Route>
                      {/* 404 Catch-All Route */}
                      <Route path="*" element={<NotFoundPage />}></Route>
                    </AnimationRoutes>
                  </React.Suspense>
                </AuthInitializer>
              </ZMPRouter>
            </SnackbarProvider>
          </QueryClientProvider>
        </App>
      </I18nProvider>
    </ErrorBoundary>
  );
};
export default Layout;
