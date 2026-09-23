import React, { useEffect } from "react";
import { useLocation } from "zmp-ui";
import { useI18n } from "@/i18n";
import finwiseLogo from "@/static/logo.png";

const APP_NAME = "FinWise";

const PAGE_TITLES: ReadonlyArray<{
  matches: (pathname: string) => boolean;
  key: string;
}> = [
  { matches: (pathname) => pathname === "/", key: "document.home" },
  { matches: (pathname) => pathname === "/login", key: "document.login" },
  { matches: (pathname) => pathname === "/register", key: "document.register" },
  { matches: (pathname) => pathname === "/forgot-password", key: "document.forgotPassword" },
  { matches: (pathname) => pathname === "/reset-password", key: "document.resetPassword" },
  { matches: (pathname) => pathname === "/profile", key: "document.profile" },
  { matches: (pathname) => pathname === "/wallets", key: "document.wallets" },
  { matches: (pathname) => pathname.startsWith("/wallets/"), key: "document.walletDetail" },
  { matches: (pathname) => pathname === "/categories", key: "document.categories" },
  { matches: (pathname) => pathname === "/transactions", key: "document.transactions" },
  { matches: (pathname) => pathname === "/transfers", key: "document.transfers" },
  { matches: (pathname) => pathname === "/budgets", key: "document.budgets" },
  { matches: (pathname) => pathname.startsWith("/budgets/"), key: "document.budgetDetail" },
  { matches: (pathname) => pathname === "/saving-goals", key: "document.savingGoals" },
  { matches: (pathname) => pathname.startsWith("/saving-goals/"), key: "document.savingGoalDetail" },
  { matches: (pathname) => pathname === "/reports", key: "document.reports" },
  { matches: (pathname) => pathname === "/statements" || pathname.startsWith("/statements/"), key: "document.statements" },
  { matches: (pathname) => pathname === "/forecast", key: "document.forecast" },
  { matches: (pathname) => pathname === "/simulations", key: "document.simulations" },
  { matches: (pathname) => pathname === "/anomalies", key: "document.anomalies" },
  { matches: (pathname) => pathname === "/subscriptions", key: "document.subscriptions" },
  { matches: (pathname) => pathname === "/recurring-transactions", key: "document.recurringTransactions" },
  { matches: (pathname) => pathname === "/query", key: "document.query" },
  { matches: (pathname) => pathname === "/notifications", key: "document.notifications" },
  { matches: (pathname) => pathname === "/admin/integrations", key: "document.integrations" },
  { matches: (pathname) => pathname === "/admin", key: "document.admin" },
  { matches: (pathname) => pathname === "/admin/users", key: "document.adminUsers" },
  { matches: (pathname) => pathname.startsWith("/admin/users/"), key: "document.adminUserDetail" },
  { matches: (pathname) => pathname === "/admin/audit-logs", key: "document.adminAuditLogs" },
  { matches: (pathname) => pathname === "/admin/settings", key: "document.adminSettings" },
  { matches: (pathname) => pathname === "/admin/notifications", key: "document.adminNotifications" },
  { matches: (pathname) => pathname === "/admin/ai", key: "document.adminAi" },
  { matches: (pathname) => pathname === "/roles" || pathname === "/admin/roles", key: "document.roles" },
  { matches: (pathname) => pathname === "/ai-assistant", key: "document.aiAssistant" },
  { matches: (pathname) => pathname === "/style-guide", key: "document.styleGuide" },
];


export const DocumentTitle: React.FC = () => {
  const { pathname } = useLocation();
  const { t } = useI18n();

  useEffect(() => {
    // Resolve absolute URL for FinWise logo
    const fullLogoUrl = new URL(finwiseLogo, window.location.href).href;

    const updateFaviconInDoc = (doc: Document) => {
      try {
        const iconRels = ["icon", "shortcut icon", "apple-touch-icon"];
        iconRels.forEach((rel) => {
          let link: HTMLLinkElement | null = doc.querySelector(`link[rel='${rel}']`);
          if (!link) {
            link = doc.createElement("link");
            link.rel = rel;
            doc.head.appendChild(link);
          }
          if (rel !== "apple-touch-icon") {
            link.type = "image/png";
          }
          link.href = fullLogoUrl;
        });
      } catch {
        // Fallback for security restrictions
      }
    };

    // 1. Update current frame document
    updateFaviconInDoc(document);

    // 2. If running inside Zalo Mini App Simulator (parent iframe), sync to parent window
    if (window.parent && window.parent !== window) {
      try {
        // Direct update if same origin
        if (window.parent.document) {
          updateFaviconInDoc(window.parent.document);
        }
      } catch {
        // Different origin: send custom message to ZMP simulator
        try {
          window.parent.postMessage(
            {
              type: "custom",
              data: `
                try {
                  const iconRels = ["icon", "shortcut icon", "apple-touch-icon"];
                  iconRels.forEach(function(rel) {
                    var link = document.querySelector("link[rel='" + rel + "']");
                    if (!link) {
                      link = document.createElement("link");
                      link.rel = rel;
                      document.head.appendChild(link);
                    }
                    if (rel !== "apple-touch-icon") {
                      link.type = "image/png";
                    }
                    link.href = "${fullLogoUrl}";
                  });
                } catch (e) {}
              `,
            },
            "*"
          );
        } catch {
          // Ignore
        }
      }
    }
  }, []);

  useEffect(() => {
    const key = PAGE_TITLES.find((page) => page.matches(pathname))?.key;
    const fullTitle = `${key ? t(key) : t("document.default")} | ${APP_NAME}`;
    document.title = fullTitle;

    // If running in ZMP simulator iframe, sync the document title to the parent simulator
    if (window.parent && window.parent !== window) {
      try {
        if (window.parent.document) {
          window.parent.document.title = fullTitle;
        }
      } catch {
        // Different origin: use simulator config-title message
        try {
          window.parent.postMessage(
            {
              type: "config-title",
              data: fullTitle,
            },
            "*"
          );
        } catch {
          // Ignore
        }
      }
    }
  }, [pathname, t]);

  return null;
};
