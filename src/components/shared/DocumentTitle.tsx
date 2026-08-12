import React, { useEffect } from "react";
import { useLocation } from "zmp-ui";

const APP_NAME = "FinWise";
const DEFAULT_TITLE = `${APP_NAME} | Sổ tay Chi tiêu & Báo cáo Tài chính`;

const PAGE_TITLES: ReadonlyArray<{
  matches: (pathname: string) => boolean;
  title: string;
}> = [
  { matches: (pathname) => pathname === "/", title: "Trang chủ" },
  { matches: (pathname) => pathname === "/login", title: "Đăng nhập" },
  { matches: (pathname) => pathname === "/register", title: "Đăng ký" },
  { matches: (pathname) => pathname === "/forgot-password", title: "Quên mật khẩu" },
  { matches: (pathname) => pathname === "/reset-password", title: "Đặt lại mật khẩu" },
  { matches: (pathname) => pathname === "/profile", title: "Tài khoản" },
  { matches: (pathname) => pathname === "/wallets", title: "Ví của tôi" },
  { matches: (pathname) => pathname.startsWith("/wallets/"), title: "Chi tiết ví" },
  { matches: (pathname) => pathname === "/style-guide", title: "Style Guide" },
];

function getDocumentTitle(pathname: string): string {
  const pageTitle = PAGE_TITLES.find((page) => page.matches(pathname))?.title;

  return pageTitle ? `${pageTitle} | ${APP_NAME}` : DEFAULT_TITLE;
}

export const DocumentTitle: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = getDocumentTitle(pathname);
  }, [pathname]);

  return null;
};
