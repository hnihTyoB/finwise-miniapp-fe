import { Page, Route } from '@playwright/test';

export const USER_PERMISSIONS = [
  'WALLET_READ',
  'WALLET_CREATE',
  'WALLET_UPDATE',
  'WALLET_DELETE',
  'CATEGORY_READ',
  'CATEGORY_CREATE',
  'CATEGORY_UPDATE',
  'CATEGORY_DELETE',
  'TRANSACTION_READ',
  'TRANSACTION_CREATE',
  'TRANSACTION_UPDATE',
  'TRANSACTION_DELETE',
  'TRANSFER_READ',
  'TRANSFER_CREATE',
  'TRANSFER_DELETE',
  'BUDGET_READ',
  'SAVING_GOAL_READ',
  'REPORT_READ',
  'FORECAST_READ',
  'RECURRING_TRANSACTION_READ',
  'QUERY_EXECUTE',
  'NOTIFICATION_READ',
  'AI_ASSISTANT_USE',
];

export const ADMIN_PERMISSIONS = [
  ...USER_PERMISSIONS,
  'USER_READ',
  'USER_CREATE',
  'USER_UPDATE',
  'USER_DELETE',
  'USER_RESTORE',
  'ROLE_READ',
  'ROLE_CREATE',
  'ROLE_UPDATE',
  'ROLE_DELETE',
  'PERMISSION_READ',
  'ROLE_PERMISSION_ASSIGN',
  'AUDIT_LOG_READ',
  'SYSTEM_CONFIG_READ',
  'NOTIFICATION_ADMIN_READ',
  'AI_ADMIN_READ',
  'API_KEY_READ',
  'WEBHOOK_READ',
];

export interface MockUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  avatarPositionX: number;
  avatarPositionY: number;
  roleId: string;
  role: { id: string; name: string };
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MockWallet {
  id: string;
  name: string;
  balance: string;
  currency: string;
  type: 'STANDARD' | 'SAVINGS_ACCOUNT';
  icon: string | null;
  color: string | null;
  description: string | null;
  isDefault: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MockCategory {
  id: string;
  parentId: string | null;
  name: string;
  type: 'INCOME' | 'EXPENSE';
  icon: string | null;
  color: string | null;
  isSystem: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  children: MockCategory[];
}

export interface MockTransaction {
  id: string;
  walletId: string;
  categoryId: string;
  amount: string;
  type: 'INCOME' | 'EXPENSE';
  description: string | null;
  receiptUrl: string | null;
  location: string | null;
  date: string;
  createdAt: string;
  updatedAt: string;
  wallet: { id: string; name: string; currency: string };
  category: {
    id: string;
    name: string;
    type: 'INCOME' | 'EXPENSE';
    icon: string | null;
    color: string | null;
  };
}

export interface MockTransfer {
  id: string;
  sourceWalletId: string;
  destinationWalletId: string;
  amount: string;
  note: string | null;
  transferredAt: string;
  createdAt: string;
  updatedAt: string;
  sourceWallet: {
    id: string;
    name: string;
    currency: string;
    icon: string | null;
    color: string | null;
  };
  destinationWallet: {
    id: string;
    name: string;
    currency: string;
    icon: string | null;
    color: string | null;
  };
}

export interface MockApiOptions {
  role?: 'USER' | 'ADMIN';
  email?: string;
  password?: string;
  fullName?: string;
  permissions?: string[];
  adminStats?: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    deletedUsers: number;
    totalRoles: number;
  };
}

export interface MockApiController {
  user: MockUser;
  wallets: MockWallet[];
  transactions: MockTransaction[];
  transfers: MockTransfer[];
  getRefreshCount: () => number;
  getLastAuthHeader: () => string | null;
  getIdempotencyKeys: () => Array<{ method: string; path: string; key: string }>;
  failNextProtectedRequestWith401: (pathIncludes?: string) => void;
  seedSession: (page: Page) => Promise<void>;
}

const nowIso = () => new Date().toISOString();
const todayDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

function paginate<T>(items: T[], page = 1, limit = 20) {
  const safePage = Math.max(1, page);
  const safeLimit = Math.max(1, limit);
  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  const start = (safePage - 1) * safeLimit;
  return {
    data: items.slice(start, start + safeLimit),
    meta: { total, page: safePage, limit: safeLimit, totalPages },
  };
}

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(body),
  });
}

export async function setupMockApi(
  page: Page,
  options: MockApiOptions = {},
): Promise<MockApiController> {
  const role = options.role ?? 'USER';
  const email = options.email ?? (role === 'ADMIN' ? 'admin@finwise.local' : 'user@finwise.local');
  const validPassword = options.password ?? 'Password@123';
  const roleId = role === 'ADMIN' ? 'role-admin' : 'role-user';
  const permissions =
    options.permissions ?? (role === 'ADMIN' ? ADMIN_PERMISSIONS : USER_PERMISSIONS);

  const user: MockUser = {
    id: role === 'ADMIN' ? 'user-admin-1' : 'user-normal-1',
    email,
    fullName: options.fullName ?? (role === 'ADMIN' ? 'Quản Trị Viên' : 'Nguyễn Văn A'),
    avatarUrl: null,
    avatarPositionX: 50,
    avatarPositionY: 50,
    roleId,
    role: { id: roleId, name: role },
    permissions,
    isActive: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  const wallets: MockWallet[] = [
    {
      id: 'wallet-cash',
      name: 'Ví Tiền Mặt',
      balance: '5000000.00',
      currency: 'VND',
      type: 'STANDARD',
      icon: 'cash',
      color: '#10B981',
      description: 'Tiền mặt chi tiêu hàng ngày',
      isDefault: true,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
    {
      id: 'wallet-bank',
      name: 'Techcombank',
      balance: '20000000.00',
      currency: 'VND',
      type: 'STANDARD',
      icon: 'bank',
      color: '#3B82F6',
      description: 'Tài khoản nhận lương',
      isDefault: false,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    },
  ];

  const categories: MockCategory[] = [
    {
      id: 'cat-food',
      parentId: null,
      name: 'Ăn uống',
      type: 'EXPENSE',
      icon: 'food',
      color: '#F43F5E',
      isSystem: true,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      children: [],
    },
    {
      id: 'cat-salary',
      parentId: null,
      name: 'Lương thưởng',
      type: 'INCOME',
      icon: 'salary',
      color: '#10B981',
      isSystem: true,
      isArchived: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      children: [],
    },
  ];

  const transactions: MockTransaction[] = [
    {
      id: 'tx-seed-1',
      walletId: 'wallet-cash',
      categoryId: 'cat-food',
      amount: '50000.00',
      type: 'EXPENSE',
      description: 'Cà phê sáng',
      receiptUrl: null,
      location: 'TP.HCM',
      date: todayDate(),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      wallet: { id: 'wallet-cash', name: 'Ví Tiền Mặt', currency: 'VND' },
      category: {
        id: 'cat-food',
        name: 'Ăn uống',
        type: 'EXPENSE',
        icon: 'food',
        color: '#F43F5E',
      },
    },
  ];

  const transfers: MockTransfer[] = [];

  const adminStats = options.adminStats ?? {
    totalUsers: 42,
    activeUsers: 38,
    inactiveUsers: 3,
    deletedUsers: 1,
    totalRoles: 4,
  };

  let tokenVersion = 1;
  let refreshCount = 0;
  let currentAccessToken = `access-token-v${tokenVersion}`;
  const currentRefreshToken = 'refresh-token-valid';
  let lastAuthHeader: string | null = null;
  const idempotencyKeys: Array<{ method: string; path: string; key: string }> = [];
  let pending401: { pathIncludes?: string } | null = null;

  await page.route('**/api/v1/**', async (route) => {
    const req = route.request();
    const method = req.method().toUpperCase();
    const url = new URL(req.url());
    const apiIdx = url.pathname.indexOf('/api/v1');
    const path = apiIdx >= 0 ? url.pathname.slice(apiIdx + '/api/v1'.length) : url.pathname;
    const authHeader = req.headers()['authorization'] ?? null;

    if (authHeader) {
      lastAuthHeader = authHeader;
    }

    // Handle SSE notification stream cleanly without hanging
    if (path === '/notifications/stream') {
      return route.fulfill({
        status: 200,
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        },
        body: 'event: connected\ndata: {"ok":true}\n\n',
      });
    }

    // ─── Auth endpoints ───────────────────────────────────────────────────
    if (path === '/auth/login' && method === 'POST') {
      const body = req.postDataJSON() as { email?: string; password?: string } | null;
      if (!body || body.email !== email || body.password !== validPassword) {
        return json(
          route,
          {
            success: false,
            message: 'Email hoặc mật khẩu không chính xác',
            code: 'INVALID_CREDENTIALS',
          },
          401,
        );
      }

      tokenVersion += 1;
      currentAccessToken = `access-token-v${tokenVersion}`;
      return json(route, {
        success: true,
        message: 'Đăng nhập thành công',
        data: {
          user,
          accessToken: currentAccessToken,
          refreshToken: currentRefreshToken,
        },
      });
    }

    if (path === '/auth/refresh' && method === 'POST') {
      refreshCount += 1;
      tokenVersion += 1;
      currentAccessToken = `access-token-v${tokenVersion}`;
      return json(route, {
        success: true,
        data: {
          user,
          accessToken: currentAccessToken,
          refreshToken: currentRefreshToken,
        },
      });
    }

    if (path === '/auth/logout' && method === 'POST') {
      return json(route, { success: true, message: 'Đăng xuất thành công' });
    }

    // Simulate one-shot 401 on protected endpoint for silent refresh test
    const isPublicPath =
      path === '/auth/login' ||
      path === '/auth/refresh' ||
      path === '/auth/logout' ||
      path === '/system/public-config';

    if (
      !isPublicPath &&
      pending401 &&
      (!pending401.pathIncludes || path.includes(pending401.pathIncludes))
    ) {
      pending401 = null;
      return json(
        route,
        { success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' },
        401,
      );
    }

    if (path === '/auth/me' && method === 'GET') {
      return json(route, { success: true, data: user });
    }

    if (path === '/system/public-config' && method === 'GET') {
      return json(route, { success: true, data: { maintenanceMode: false } });
    }

    // ─── Wallets ──────────────────────────────────────────────────────────
    if (path === '/wallets' && method === 'GET') {
      const pageNum = Number(url.searchParams.get('page') || 1);
      const limit = Number(url.searchParams.get('limit') || 20);
      const includeArchived = url.searchParams.get('includeArchived') === 'true';
      const type = url.searchParams.get('type');
      const filtered = wallets.filter((w) => {
        if (!includeArchived && w.isArchived) return false;
        if (type && w.type !== type) return false;
        return true;
      });
      return json(route, { success: true, ...paginate(filtered, pageNum, limit) });
    }

    if (path.startsWith('/wallets/') && method === 'GET') {
      const id = path.split('/')[2];
      const wallet = wallets.find((w) => w.id === id);
      if (!wallet) return json(route, { success: false, message: 'Wallet not found' }, 404);
      return json(route, { success: true, data: wallet });
    }

    // ─── Categories ───────────────────────────────────────────────────────
    if (path === '/categories/tree' && method === 'GET') {
      return json(route, { success: true, data: categories });
    }

    if (path === '/categories' && method === 'GET') {
      return json(route, { success: true, ...paginate(categories, 1, 100) });
    }

    // ─── AI Receipt OCR ───────────────────────────────────────────────────
    if (path === '/ai-assistant/receipts/extract' && method === 'POST') {
      const rawBody = req.postData() || '';
      const isTechcombank = rawBody.toLowerCase().includes('techcombank');
      if (isTechcombank) {
        return json(route, {
          success: true,
          data: {
            documentType: 'BANK_TRANSFER',
            transactionType: 'EXPENSE',
            bankName: 'Techcombank',
            referenceCode: 'FT27010188912',
            merchant: 'Techcombank — NGUYEN MINH TUAN',
            transactionDate: todayDate(),
            totalAmount: '1850000',
            currency: 'VND',
            taxAmount: null,
            category: {
              id: 'cat-food',
              name: 'Ăn uống',
              type: 'EXPENSE',
              icon: 'food',
              color: '#F43F5E',
            },
            lineItems: [],
            rawText: 'TECHCOMBANK\n1.850.000 VND\nFT27010188912',
            confidence: 0.97,
            warnings: [],
          },
          meta: {
            provider: 'mock',
            model: 'mock-vision',
            usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
          },
        });
      }
      return json(route, {
        success: true,
        data: {
          documentType: 'RECEIPT',
          transactionType: 'EXPENSE',
          bankName: null,
          referenceCode: null,
          merchant: 'Siêu thị Co.opmart',
          transactionDate: todayDate(),
          totalAmount: '250000',
          currency: 'VND',
          taxAmount: '20000',
          category: {
            id: 'cat-food',
            name: 'Ăn uống',
            type: 'EXPENSE',
            icon: 'food',
            color: '#F43F5E',
          },
          lineItems: [
            { name: 'Sữa chua hoa quả Co.op', quantity: 2, unitPrice: '35000', totalAmount: '70000' },
          ],
          rawText: 'CO.OPMART 250.000 VND',
          confidence: 0.96,
          warnings: [],
        },
        meta: {
          provider: 'mock',
          model: 'mock-vision',
          usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        },
      });
    }

    if (path.match(/^\/transactions\/[^/]+\/receipt$/) && method === 'PUT') {
      const txId = path.split('/')[2];
      const tx = transactions.find((item) => item.id === txId);
      if (tx) {
        tx.receiptUrl = '/mock-receipt.png';
      }
      return json(route, { success: true, data: tx ?? transactions[0] });
    }

    // ─── Transactions ─────────────────────────────────────────────────────
    if (path === '/transactions' && method === 'GET') {
      const pageNum = Number(url.searchParams.get('page') || 1);
      const limit = Number(url.searchParams.get('limit') || 20);
      const search = (url.searchParams.get('search') || '').trim().toLowerCase();
      const filtered = search
        ? transactions.filter((t) => (t.description || '').toLowerCase().includes(search))
        : transactions;
      return json(route, { success: true, ...paginate(filtered, pageNum, limit) });
    }

    if (path === '/transactions' && method === 'POST') {
      const idemKey = req.headers()['idempotency-key'];
      if (idemKey) {
        idempotencyKeys.push({ method, path, key: idemKey });
      }
      const body = req.postDataJSON() as {
        walletId: string;
        categoryId: string;
        amount: string;
        type: 'INCOME' | 'EXPENSE';
        description?: string | null;
        location?: string | null;
        date: string;
      };
      const wallet = wallets.find((w) => w.id === body.walletId);
      const category = categories.find((c) => c.id === body.categoryId);
      if (!wallet || !category) {
        return json(route, { success: false, message: 'Wallet or category not found' }, 404);
      }

      const amountNum = Number(body.amount);
      const currentBal = Number(wallet.balance);
      const nextBal = body.type === 'INCOME' ? currentBal + amountNum : currentBal - amountNum;
      wallet.balance = nextBal.toFixed(2);
      wallet.updatedAt = nowIso();

      const created: MockTransaction = {
        id: `tx-${Date.now()}`,
        walletId: wallet.id,
        categoryId: category.id,
        amount: amountNum.toFixed(2),
        type: body.type,
        description: body.description ?? null,
        receiptUrl: null,
        location: body.location ?? null,
        date: body.date,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        wallet: { id: wallet.id, name: wallet.name, currency: wallet.currency },
        category: {
          id: category.id,
          name: category.name,
          type: category.type,
          icon: category.icon,
          color: category.color,
        },
      };
      transactions.unshift(created);
      return json(route, { success: true, data: created }, 201);
    }

    // ─── Transfers ────────────────────────────────────────────────────────
    if (path === '/transfers' && method === 'GET') {
      const pageNum = Number(url.searchParams.get('page') || 1);
      const limit = Number(url.searchParams.get('limit') || 20);
      return json(route, { success: true, ...paginate(transfers, pageNum, limit) });
    }

    if (path === '/transfers' && method === 'POST') {
      const idemKey = req.headers()['idempotency-key'];
      if (idemKey) {
        idempotencyKeys.push({ method, path, key: idemKey });
      }
      const body = req.postDataJSON() as {
        sourceWalletId: string;
        destinationWalletId: string;
        amount: string;
        note?: string | null;
        transferredAt: string;
      };
      const source = wallets.find((w) => w.id === body.sourceWalletId);
      const destination = wallets.find((w) => w.id === body.destinationWalletId);
      if (!source || !destination) {
        return json(route, { success: false, message: 'Wallet not found' }, 404);
      }

      const amountNum = Number(body.amount);
      source.balance = (Number(source.balance) - amountNum).toFixed(2);
      destination.balance = (Number(destination.balance) + amountNum).toFixed(2);
      source.updatedAt = nowIso();
      destination.updatedAt = nowIso();

      const created: MockTransfer = {
        id: `tr-${Date.now()}`,
        sourceWalletId: source.id,
        destinationWalletId: destination.id,
        amount: amountNum.toFixed(2),
        note: body.note ?? null,
        transferredAt: body.transferredAt,
        createdAt: nowIso(),
        updatedAt: nowIso(),
        sourceWallet: {
          id: source.id,
          name: source.name,
          currency: source.currency,
          icon: source.icon,
          color: source.color,
        },
        destinationWallet: {
          id: destination.id,
          name: destination.name,
          currency: destination.currency,
          icon: destination.icon,
          color: destination.color,
        },
      };
      transfers.unshift(created);
      return json(route, { success: true, data: created }, 201);
    }

    // ─── Admin & RBAC ─────────────────────────────────────────────────────
    if (path === '/users/admin/stats' && method === 'GET') {
      if (!user.permissions.includes('USER_READ')) {
        return json(route, { success: false, message: 'Forbidden', code: 'FORBIDDEN' }, 403);
      }
      return json(route, { success: true, data: adminStats });
    }

    if (path === '/audit-logs' && method === 'GET') {
      if (!user.permissions.includes('AUDIT_LOG_READ')) {
        return json(route, { success: false, message: 'Forbidden', code: 'FORBIDDEN' }, 403);
      }
      return json(route, { success: true, ...paginate([], 1, 10) });
    }

    // ─── Auxiliary background endpoints ───────────────────────────────────
    if (path === '/notifications/unread-count') {
      return json(route, { success: true, data: { count: 0 } });
    }
    if (path === '/notifications') {
      return json(route, { success: true, ...paginate([], 1, 20) });
    }
    if (path === '/debts/summary') {
      return json(route, {
        success: true,
        data: {
          totalPayable: '0.00',
          totalReceivable: '0.00',
          netDebt: '0.00',
          activePayableCount: 0,
          activeReceivableCount: 0,
          overdueCount: 0,
        },
      });
    }
    if (path === '/savings/summary') {
      return json(route, {
        success: true,
        data: {
          totalPrincipal: '0.00',
          totalAccruedInterest: '0.00',
          activeCount: 0,
        },
      });
    }
    if (path.startsWith('/reports/')) {
      return json(route, {
        success: true,
        data: {
          summary: {
            totalIncome: '0.00',
            totalExpense: '50000.00',
            netCashFlow: '-50000.00',
            savingsRate: 0,
            currency: 'VND',
          },
          categories: [],
          trend: [],
          wallets: [],
        },
      });
    }
    if (path === '/budgets' || path === '/saving-goals' || path === '/debts' || path === '/savings') {
      return json(route, { success: true, ...paginate([], 1, 20) });
    }

    return json(route, { success: true, data: [] });
  });

  return {
    user,
    wallets,
    transactions,
    transfers,
    getRefreshCount: () => refreshCount,
    getLastAuthHeader: () => lastAuthHeader,
    getIdempotencyKeys: () => [...idempotencyKeys],
    failNextProtectedRequestWith401: (pathIncludes?: string) => {
      pending401 = { pathIncludes };
    },
    seedSession: async (targetPage: Page) => {
      await targetPage.addInitScript(
        ({ accessToken, refreshToken }) => {
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', refreshToken);
          localStorage.removeItem('finwise.isGuest');
        },
        { accessToken: currentAccessToken, refreshToken: currentRefreshToken },
      );
    },
  };
}
