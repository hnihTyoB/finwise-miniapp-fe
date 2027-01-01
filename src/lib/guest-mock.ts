import { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { GUEST_USER } from "@/stores/auth-store";

const now = new Date();
const currentYear = now.getUTCFullYear();
const currentMonthIdx = now.getUTCMonth();
const currentMonth = String(currentMonthIdx + 1).padStart(2, "0");

function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addUtcDays(base: Date, days: number): Date {
  return new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + days));
}

function daysAgoStr(days: number): string {
  return formatUtcDate(addUtcDays(now, -days));
}

function monthDayStr(day: number): string {
  const lastDay = new Date(Date.UTC(currentYear, currentMonthIdx + 1, 0)).getUTCDate();
  return formatUtcDate(new Date(Date.UTC(currentYear, currentMonthIdx, Math.max(1, Math.min(lastDay, day)))));
}

const todayStr = formatUtcDate(now);
const yesterdayStr = daysAgoStr(1);
const startOfMonthStr = monthDayStr(1);
const endOfMonthStr = formatUtcDate(new Date(Date.UTC(currentYear, currentMonthIdx + 1, 0)));

const GUEST_WALLETS = [
  {
    id: "wallet-guest-1",
    name: "Ví Tiền Mặt",
    balance: "5500000",
    currency: "VND",
    icon: "cash",
    color: "#10B981",
    description: "Tiền mặt tiêu dùng hàng ngày",
    isDefault: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "wallet-guest-2",
    name: "Techcombank",
    balance: "38200000",
    currency: "VND",
    icon: "bank",
    color: "#3B82F6",
    description: "Tài khoản nhận lương chính",
    isDefault: false,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "wallet-guest-3",
    name: "Quỹ Tiết Kiệm",
    balance: "120000000",
    currency: "VND",
    icon: "savings",
    color: "#8B5CF6",
    description: "Tài khoản tích lũy dài hạn",
    isDefault: false,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "wallet-guest-shared",
    name: "Quỹ Chung Gia Đình",
    balance: "18500000",
    currency: "VND",
    icon: "family",
    color: "#F59E0B",
    description: "Quỹ chi tiêu chung của gia đình",
    isDefault: false,
    isArchived: false,
    isShared: true,
    myRole: "OWNER" as const,
    membersSummary: {
      totalActiveMembers: 2,
      members: [
        {
          id: "member-guest-1",
          userId: GUEST_USER.id,
          role: "OWNER" as const,
          nickname: "Chồng",
          user: {
            id: GUEST_USER.id,
            fullName: GUEST_USER.fullName,
            avatarUrl: GUEST_USER.avatarUrl,
          },
        },
        {
          id: "member-guest-2",
          userId: "guest-partner-id",
          role: "MEMBER" as const,
          nickname: "Vợ yêu",
          user: {
            id: "guest-partner-id",
            fullName: "Nguyễn Thị Hoa",
            avatarUrl: null,
          },
        },
      ],
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const GUEST_MEMBERS = [
  {
    id: "member-guest-1",
    walletId: "wallet-guest-shared",
    userId: GUEST_USER.id,
    role: "OWNER" as const,
    nickname: "Chồng",
    status: "ACTIVE" as const,
    monthlySpendingLimit: null,
    currentMonthSpent: "3500000.00",
    remainingLimit: null,
    joinedAt: new Date().toISOString(),
    user: {
      id: GUEST_USER.id,
      fullName: GUEST_USER.fullName,
      avatarUrl: GUEST_USER.avatarUrl,
      email: GUEST_USER.email,
      phoneNumber: GUEST_USER.phoneNumber,
    },
  },
  {
    id: "member-guest-2",
    walletId: "wallet-guest-shared",
    userId: "guest-partner-id",
    role: "MEMBER" as const,
    nickname: "Vợ yêu",
    status: "ACTIVE" as const,
    monthlySpendingLimit: "5000000.00",
    currentMonthSpent: "2450000.00",
    remainingLimit: "2550000.00",
    joinedAt: new Date().toISOString(),
    user: {
      id: "guest-partner-id",
      fullName: "Nguyễn Thị Hoa",
      avatarUrl: null,
      email: "hoa.nguyen@example.com",
      phoneNumber: "0987654321",
    },
  },
];

const GUEST_SHARED_ANALYTICS = {
  walletId: "wallet-guest-shared",
  walletName: "Quỹ Chung Gia Đình",
  currency: "VND",
  period: {
    from: startOfMonthStr,
    to: todayStr,
  },
  totalIncome: "25000000.00",
  totalExpense: "5950000.00",
  totalSpent: "5950000.00",
  currentBalance: "18500000.00",
  memberBreakdown: [
    {
      userId: GUEST_USER.id,
      fullName: GUEST_USER.fullName,
      avatarUrl: GUEST_USER.avatarUrl,
      nickname: "Chồng",
      role: "OWNER" as const,
      spentAmount: "3500000.00",
      totalSpent: "3500000.00",
      percentage: 58.8,
      spendingPercentage: "58.8",
      transactionCount: 8,
      monthlyLimit: null,
      limitUsagePercentage: null,
    },
    {
      userId: "guest-partner-id",
      fullName: "Nguyễn Thị Hoa",
      avatarUrl: null,
      nickname: "Vợ yêu",
      role: "MEMBER" as const,
      spentAmount: "2450000.00",
      totalSpent: "2450000.00",
      percentage: 41.2,
      spendingPercentage: "41.2",
      transactionCount: 6,
      monthlyLimit: "5000000.00",
      limitUsagePercentage: 49.0,
    },
  ],
  settlementSummary: [
    {
      userId: GUEST_USER.id,
      fullName: "Chồng",
      totalInjected: "15000000.00",
      totalSpent: "3500000.00",
      netBalance: "11500000.00",
    },
    {
      userId: "guest-partner-id",
      fullName: "Vợ yêu",
      totalInjected: "10000000.00",
      totalSpent: "2450000.00",
      netBalance: "7550000.00",
    },
  ],
};

const GUEST_CATEGORIES = [
  {
    id: "cat-income-1",
    parentId: null,
    name: "Lương & Thu nhập",
    type: "INCOME" as const,
    color: "#10B981",
    icon: "wallet",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-1",
        parentId: "cat-income-1",
        name: "Lương chính",
        type: "INCOME" as const,
        color: "#10B981",
        icon: "briefcase",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-2",
        parentId: "cat-income-1",
        name: "Thưởng dự án",
        type: "INCOME" as const,
        color: "#34D399",
        icon: "gift",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-1",
    parentId: null,
    name: "Ăn uống",
    type: "EXPENSE" as const,
    color: "#F59E0B",
    icon: "utensils",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-3",
        parentId: "cat-expense-1",
        name: "Cà phê & Đồ uống",
        type: "EXPENSE" as const,
        color: "#D97706",
        icon: "coffee",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-4",
        parentId: "cat-expense-1",
        name: "Ăn trưa & Tối",
        type: "EXPENSE" as const,
        color: "#F59E0B",
        icon: "restaurant",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-5",
        parentId: "cat-expense-1",
        name: "Đi siêu thị",
        type: "EXPENSE" as const,
        color: "#B45309",
        icon: "cart",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-2",
    parentId: null,
    name: "Di chuyển",
    type: "EXPENSE" as const,
    color: "#3B82F6",
    icon: "car",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-6",
        parentId: "cat-expense-2",
        name: "Xăng xe",
        type: "EXPENSE" as const,
        color: "#2563EB",
        icon: "fuel",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-7",
        parentId: "cat-expense-2",
        name: "Gửi xe",
        type: "EXPENSE" as const,
        color: "#1D4ED8",
        icon: "parking",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-3",
    parentId: null,
    name: "Hóa đơn & Tiện ích",
    type: "EXPENSE" as const,
    color: "#EC4899",
    icon: "receipt",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-8",
        parentId: "cat-expense-3",
        name: "Internet & 4G",
        type: "EXPENSE" as const,
        color: "#DB2777",
        icon: "wifi",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-9",
        parentId: "cat-expense-3",
        name: "Điện nước",
        type: "EXPENSE" as const,
        color: "#BE185D",
        icon: "bolt",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-4",
    parentId: null,
    name: "Mua sắm",
    type: "EXPENSE" as const,
    color: "#8B5CF6",
    icon: "shopping-bag",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-10",
        parentId: "cat-expense-4",
        name: "Quần áo & Phụ kiện",
        type: "EXPENSE" as const,
        color: "#7C3AED",
        icon: "tag",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-11",
        parentId: "cat-expense-4",
        name: "Đồ công nghệ",
        type: "EXPENSE" as const,
        color: "#6D28D9",
        icon: "laptop",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-5",
    parentId: null,
    name: "Giải trí & Du lịch",
    type: "EXPENSE" as const,
    color: "#06B6D4",
    icon: "film",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-12",
        parentId: "cat-expense-5",
        name: "Streaming & Phim ảnh",
        type: "EXPENSE" as const,
        color: "#0891B2",
        icon: "play",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-13",
        parentId: "cat-expense-5",
        name: "Dã ngoại & Du lịch",
        type: "EXPENSE" as const,
        color: "#0E7490",
        icon: "plane",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "cat-expense-6",
    parentId: null,
    name: "Sức khỏe & Giáo dục",
    type: "EXPENSE" as const,
    color: "#10B981",
    icon: "heart",
    isSystem: true,
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    children: [
      {
        id: "cat-sub-14",
        parentId: "cat-expense-6",
        name: "Khám bệnh & Thuốc",
        type: "EXPENSE" as const,
        color: "#059669",
        icon: "medical",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "cat-sub-15",
        parentId: "cat-expense-6",
        name: "Sách & Khóa học",
        type: "EXPENSE" as const,
        color: "#047857",
        icon: "book",
        isSystem: false,
        isArchived: false,
        children: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
];

const GUEST_TRANSACTIONS = [
  {
    id: "tx-guest-1",
    walletId: "wallet-guest-1",
    categoryId: "cat-sub-3",
    amount: "55000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-3", name: "Cà phê & Đồ uống", type: "EXPENSE" as const, color: "#D97706", icon: "coffee" },
    wallet: { id: "wallet-guest-1", name: "Ví Tiền Mặt", currency: "VND" },
    date: todayStr,
    transactionDate: todayStr,
    note: "Cà phê sáng cùng bạn bè",
    description: "Cà phê Highlands",
    receiptUrl: null,
    location: "Highlands Coffee",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-2",
    walletId: "wallet-guest-shared",
    categoryId: "cat-sub-5",
    amount: "680000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-5", name: "Đi siêu thị", type: "EXPENSE" as const, color: "#B45309", icon: "cart" },
    wallet: { id: "wallet-guest-shared", name: "Quỹ Chung Gia Đình", currency: "VND" },
    date: todayStr,
    transactionDate: todayStr,
    note: "Mua thực phẩm tuần mới cho gia đình",
    description: "Siêu thị WinMart",
    receiptUrl: null,
    location: "WinMart+",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-3",
    walletId: "wallet-guest-1",
    categoryId: "cat-sub-6",
    amount: "90000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-6", name: "Xăng xe", type: "EXPENSE" as const, color: "#2563EB", icon: "fuel" },
    wallet: { id: "wallet-guest-1", name: "Ví Tiền Mặt", currency: "VND" },
    date: daysAgoStr(1),
    transactionDate: daysAgoStr(1),
    note: "Đổ xăng xe máy",
    description: "Đổ xăng Petrolimex",
    receiptUrl: null,
    location: "Petrolimex",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-4",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-1",
    amount: "26000000",
    type: "INCOME" as const,
    category: { id: "cat-sub-1", name: "Lương chính", type: "INCOME" as const, color: "#10B981", icon: "briefcase" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(26),
    transactionDate: daysAgoStr(26),
    note: "Lương chuyển khoản hàng tháng",
    description: "Nhận lương công ty",
    receiptUrl: null,
    location: null,
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-5",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-8",
    amount: "240000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-8", name: "Internet & 4G", type: "EXPENSE" as const, color: "#DB2777", icon: "wifi" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(22),
    transactionDate: daysAgoStr(22),
    note: "Cước Internet FPT cáp quang",
    description: "Tiền mạng FPT",
    receiptUrl: null,
    location: null,
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-6",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-4",
    amount: "580000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-4", name: "Ăn trưa & Tối", type: "EXPENSE" as const, color: "#F59E0B", icon: "restaurant" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(18),
    transactionDate: daysAgoStr(18),
    note: "Ăn tối liên hoan cuối tuần",
    description: "Nhà hàng lẩu nướng",
    receiptUrl: null,
    location: "King BBQ",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-7",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-10",
    amount: "1290000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-10", name: "Quần áo & Phụ kiện", type: "EXPENSE" as const, color: "#7C3AED", icon: "tag" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(15),
    transactionDate: daysAgoStr(15),
    note: "Áo khoác và sơ mi công sở",
    description: "Mua sắm Uniqlo",
    receiptUrl: null,
    location: "Uniqlo Vincom",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-8",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-2",
    amount: "6500000",
    type: "INCOME" as const,
    category: { id: "cat-sub-2", name: "Thưởng dự án", type: "INCOME" as const, color: "#34D399", icon: "gift" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(12),
    transactionDate: daysAgoStr(12),
    note: "Thưởng KPI quý",
    description: "Thưởng dự án FinWise",
    receiptUrl: null,
    location: null,
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-9",
    walletId: "wallet-guest-shared",
    categoryId: "cat-sub-9",
    amount: "1120000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-9", name: "Điện nước", type: "EXPENSE" as const, color: "#BE185D", icon: "bolt" },
    wallet: { id: "wallet-guest-shared", name: "Quỹ Chung Gia Đình", currency: "VND" },
    date: daysAgoStr(11),
    transactionDate: daysAgoStr(11),
    note: "Thanh toán tiền điện sinh hoạt EVN",
    description: "Hóa đơn điện nước",
    receiptUrl: null,
    location: "EVN HCMC",
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-10",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-12",
    amount: "260000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-12", name: "Streaming & Phim ảnh", type: "EXPENSE" as const, color: "#0891B2", icon: "play" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(10),
    transactionDate: daysAgoStr(10),
    note: "Gia hạn gói Netflix Ultra HD (tăng giá)",
    description: "Netflix Premium",
    receiptUrl: null,
    location: null,
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-11",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-13",
    amount: "1450000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-13", name: "Dã ngoại & Du lịch", type: "EXPENSE" as const, color: "#0E7490", icon: "plane" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(9),
    transactionDate: daysAgoStr(9),
    note: "Vé xe & homestay cuối tuần Vũng Tàu",
    description: "Du lịch cuối tuần",
    receiptUrl: null,
    location: "Vũng Tàu",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-12",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-15",
    amount: "690000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-15", name: "Sách & Khóa học", type: "EXPENSE" as const, color: "#047857", icon: "book" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(8),
    transactionDate: daysAgoStr(8),
    note: "Mua khóa học System Design & sách kỹ thuật",
    description: "Khóa học trực tuyến",
    receiptUrl: null,
    location: "Udemy / Tiki",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-13",
    walletId: "wallet-guest-1",
    categoryId: "cat-sub-14",
    amount: "320000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-14", name: "Khám bệnh & Thuốc", type: "EXPENSE" as const, color: "#059669", icon: "medical" },
    wallet: { id: "wallet-guest-1", name: "Ví Tiền Mặt", currency: "VND" },
    date: daysAgoStr(7),
    transactionDate: daysAgoStr(7),
    note: "Mua vitamin & thuốc cảm cúm",
    description: "Nhà thuốc Long Châu",
    receiptUrl: null,
    location: "Long Châu",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-14",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-11",
    amount: "1360000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-11", name: "Đồ công nghệ", type: "EXPENSE" as const, color: "#6D28D9", icon: "laptop" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(6),
    transactionDate: daysAgoStr(6),
    note: "Chuột không dây Logitech MX",
    description: "Phụ kiện làm việc",
    receiptUrl: null,
    location: "CellphoneS",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-15",
    walletId: "wallet-guest-1",
    categoryId: "cat-sub-7",
    amount: "450000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-7", name: "Gửi xe", type: "EXPENSE" as const, color: "#1D4ED8", icon: "parking" },
    wallet: { id: "wallet-guest-1", name: "Ví Tiền Mặt", currency: "VND" },
    date: daysAgoStr(5),
    transactionDate: daysAgoStr(5),
    note: "Phí gửi xe tháng tòa nhà & Grab",
    description: "Gửi xe & Grab",
    receiptUrl: null,
    location: "Bitexco Tower",
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-16",
    walletId: "wallet-guest-shared",
    categoryId: "cat-sub-4",
    amount: "920000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-4", name: "Ăn trưa & Tối", type: "EXPENSE" as const, color: "#F59E0B", icon: "restaurant" },
    wallet: { id: "wallet-guest-shared", name: "Quỹ Chung Gia Đình", currency: "VND" },
    date: daysAgoStr(4),
    transactionDate: daysAgoStr(4),
    note: "Đi ăn tối cùng gia đình",
    description: "Bữa tối gia đình",
    receiptUrl: null,
    location: "Haidilao",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-17",
    walletId: "wallet-guest-2",
    categoryId: "cat-sub-12",
    amount: "59000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-12", name: "Streaming & Phim ảnh", type: "EXPENSE" as const, color: "#0891B2", icon: "play" },
    wallet: { id: "wallet-guest-2", name: "Techcombank", currency: "VND" },
    date: daysAgoStr(3),
    transactionDate: daysAgoStr(3),
    note: "Gói Spotify Premium định kỳ",
    description: "Spotify Premium",
    receiptUrl: null,
    location: null,
    isRecurring: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "tx-guest-18",
    walletId: "wallet-guest-1",
    categoryId: "cat-sub-4",
    amount: "1245000",
    type: "EXPENSE" as const,
    category: { id: "cat-sub-4", name: "Ăn trưa & Tối", type: "EXPENSE" as const, color: "#F59E0B", icon: "restaurant" },
    wallet: { id: "wallet-guest-1", name: "Ví Tiền Mặt", currency: "VND" },
    date: daysAgoStr(2),
    transactionDate: daysAgoStr(2),
    note: "Tổng hợp cơm trưa văn phòng & đồ ăn vặt",
    description: "Ăn trưa văn phòng",
    receiptUrl: null,
    location: "Quận 1",
    isRecurring: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const GUEST_TRANSFERS = [
  {
    id: "transfer-guest-1",
    sourceWalletId: "wallet-guest-2",
    destinationWalletId: "wallet-guest-1",
    amount: "2000000",
    note: "Rút tiền mặt tiêu vặt",
    transferredAt: `${yesterdayStr}T10:00:00Z`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sourceWallet: GUEST_WALLETS[1],
    destinationWallet: GUEST_WALLETS[0],
  },
];

const GUEST_BUDGETS = [
  {
    id: "budget-guest-1",
    name: "Ngân sách Ăn uống tháng này",
    amount: "6000000",
    currency: "VND",
    type: "CATEGORY" as const,
    period: "MONTHLY" as const,
    categoryId: "cat-expense-1",
    startDate: startOfMonthStr,
    endDate: endOfMonthStr,
    alertThreshold: "80",
    isArchived: false,
    isRecurring: true,
    autoRenew: true,
    recurrenceGroupId: null,
    rolloverMode: "RESET" as const,
    rolloverAmount: "0",
    autoRenewUntil: null,
    renewedAt: null,
    parentBudgetId: null,
    category: { id: "cat-expense-1", name: "Ăn uống", type: "EXPENSE" as const, color: "#F59E0B", icon: "utensils" },
    usage: {
      spent: "3480000",
      spentAmount: "3480000",
      remaining: "2520000",
      remainingAmount: "2520000",
      usagePercentage: "58.00",
      transactionCount: 5,
      lastTransactionAt: todayStr,
      timeStatus: "ACTIVE" as const,
      status: "ON_TRACK" as const,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "budget-guest-2",
    name: "Hạn mức Mua sắm cá nhân",
    amount: "3000000",
    currency: "VND",
    type: "CATEGORY" as const,
    period: "MONTHLY" as const,
    categoryId: "cat-expense-4",
    startDate: startOfMonthStr,
    endDate: endOfMonthStr,
    alertThreshold: "80",
    isArchived: false,
    isRecurring: true,
    autoRenew: true,
    recurrenceGroupId: null,
    rolloverMode: "RESET" as const,
    rolloverAmount: "0",
    autoRenewUntil: null,
    renewedAt: null,
    parentBudgetId: null,
    category: { id: "cat-expense-4", name: "Mua sắm", type: "EXPENSE" as const, color: "#8B5CF6", icon: "shopping-bag" },
    usage: {
      spent: "2650000",
      spentAmount: "2650000",
      remaining: "350000",
      remainingAmount: "350000",
      usagePercentage: "88.33",
      transactionCount: 2,
      lastTransactionAt: daysAgoStr(6),
      timeStatus: "ACTIVE" as const,
      status: "NEAR_LIMIT" as const,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "budget-guest-3",
    name: "Giải trí & Du lịch",
    amount: "1500000",
    currency: "VND",
    type: "CATEGORY" as const,
    period: "MONTHLY" as const,
    categoryId: "cat-expense-5",
    startDate: startOfMonthStr,
    endDate: endOfMonthStr,
    alertThreshold: "80",
    isArchived: false,
    isRecurring: true,
    autoRenew: true,
    recurrenceGroupId: null,
    rolloverMode: "RESET" as const,
    rolloverAmount: "0",
    autoRenewUntil: null,
    renewedAt: null,
    parentBudgetId: null,
    category: { id: "cat-expense-5", name: "Giải trí & Du lịch", type: "EXPENSE" as const, color: "#06B6D4", icon: "film" },
    usage: {
      spent: "1710000",
      spentAmount: "1710000",
      remaining: "-210000",
      remainingAmount: "-210000",
      usagePercentage: "114.00",
      transactionCount: 3,
      lastTransactionAt: daysAgoStr(3),
      timeStatus: "ACTIVE" as const,
      status: "EXCEEDED" as const,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "budget-guest-4",
    name: "Hạn mức Di chuyển",
    amount: "1200000",
    currency: "VND",
    type: "CATEGORY" as const,
    period: "MONTHLY" as const,
    categoryId: "cat-expense-2",
    startDate: startOfMonthStr,
    endDate: endOfMonthStr,
    alertThreshold: "80",
    isArchived: false,
    isRecurring: true,
    autoRenew: true,
    recurrenceGroupId: null,
    rolloverMode: "RESET" as const,
    rolloverAmount: "0",
    autoRenewUntil: null,
    renewedAt: null,
    parentBudgetId: null,
    category: { id: "cat-expense-2", name: "Di chuyển", type: "EXPENSE" as const, color: "#3B82F6", icon: "car" },
    usage: {
      spent: "540000",
      spentAmount: "540000",
      remaining: "660000",
      remainingAmount: "660000",
      usagePercentage: "45.00",
      transactionCount: 2,
      lastTransactionAt: daysAgoStr(1),
      timeStatus: "ACTIVE" as const,
      status: "ON_TRACK" as const,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const GUEST_SAVING_GOALS = [
  {
    id: "goal-guest-1",
    name: "Du lịch Đà Lạt mùa hoa",
    targetAmount: "15000000",
    currency: "VND",
    targetDate: `${currentYear}-12-31`,
    status: "ACTIVE" as const,
    completedAt: null,
    isArchived: false,
    icon: "plane",
    color: "#3B82F6",
    description: "Chuyến đi nghỉ dưỡng cuối năm cùng gia đình",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    progress: {
      savedAmount: "9500000",
      remainingAmount: "5500000",
      progressPercentage: "63.3",
      contributionCount: 3,
      lastContributionAt: todayStr,
      daysRemaining: 90,
      isOverdue: false,
    },
  },
  {
    id: "goal-guest-2",
    name: "Quỹ dự phòng khẩn cấp",
    targetAmount: "50000000",
    currency: "VND",
    targetDate: `${currentYear + 1}-06-30`,
    status: "ACTIVE" as const,
    completedAt: null,
    isArchived: false,
    icon: "shield",
    color: "#10B981",
    description: "Duy trì 6 tháng chi phí sinh hoạt tối thiểu",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    progress: {
      savedAmount: "35000000",
      remainingAmount: "15000000",
      progressPercentage: "70.0",
      contributionCount: 5,
      lastContributionAt: yesterdayStr,
      daysRemaining: 270,
      isOverdue: false,
    },
  },
  {
    id: "goal-guest-3",
    name: "Nâng cấp góc làm việc",
    targetAmount: "12000000",
    currency: "VND",
    targetDate: daysAgoStr(10),
    status: "COMPLETED" as const,
    completedAt: `${daysAgoStr(12)}T09:00:00Z`,
    isArchived: false,
    icon: "laptop",
    color: "#8B5CF6",
    description: "Màn hình 4K, ghế công thái học và đèn bàn",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    progress: {
      savedAmount: "12000000",
      remainingAmount: "0",
      progressPercentage: "100.0",
      contributionCount: 4,
      lastContributionAt: daysAgoStr(12),
      daysRemaining: 0,
      isOverdue: false,
    },
  },
];

const GUEST_SAVING_CONTRIBUTIONS: Record<string, Array<{
  id: string;
  savingGoalId: string;
  amount: string;
  contributedAt: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}>> = {
  "goal-guest-1": [
    { id: "contrib-1-1", savingGoalId: "goal-guest-1", amount: "3500000", contributedAt: `${daysAgoStr(60)}T08:30:00Z`, note: "Góp quỹ tháng đầu", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-1-2", savingGoalId: "goal-guest-1", amount: "3000000", contributedAt: `${daysAgoStr(30)}T08:30:00Z`, note: "Trích từ lương", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-1-3", savingGoalId: "goal-guest-1", amount: "3000000", contributedAt: `${todayStr}T08:30:00Z`, note: "Góp thêm cuối kỳ", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ],
  "goal-guest-2": [
    { id: "contrib-2-1", savingGoalId: "goal-guest-2", amount: "10000000", contributedAt: `${daysAgoStr(120)}T08:00:00Z`, note: "Khởi tạo quỹ dự phòng", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-2-2", savingGoalId: "goal-guest-2", amount: "7000000", contributedAt: `${daysAgoStr(90)}T08:00:00Z`, note: "Bổ sung định kỳ", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-2-3", savingGoalId: "goal-guest-2", amount: "6000000", contributedAt: `${daysAgoStr(60)}T08:00:00Z`, note: "Thưởng quý trước", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-2-4", savingGoalId: "goal-guest-2", amount: "6000000", contributedAt: `${daysAgoStr(30)}T08:00:00Z`, note: "Trích 20% thu nhập", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-2-5", savingGoalId: "goal-guest-2", amount: "6000000", contributedAt: `${yesterdayStr}T08:00:00Z`, note: "Hoàn thành kế hoạch tháng", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ],
  "goal-guest-3": [
    { id: "contrib-3-1", savingGoalId: "goal-guest-3", amount: "3000000", contributedAt: `${daysAgoStr(90)}T09:00:00Z`, note: "Đợt 1 - Đặt cọc bàn nâng hạ", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-3-2", savingGoalId: "goal-guest-3", amount: "3000000", contributedAt: `${daysAgoStr(60)}T09:00:00Z`, note: "Đợt 2 - Quỹ màn hình", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-3-3", savingGoalId: "goal-guest-3", amount: "3000000", contributedAt: `${daysAgoStr(30)}T09:00:00Z`, note: "Đợt 3 - Ghế công thái học", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { id: "contrib-3-4", savingGoalId: "goal-guest-3", amount: "3000000", contributedAt: `${daysAgoStr(12)}T09:00:00Z`, note: "Về đích 100%", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  ],
};

const GUEST_DEBTS = [
  {
    id: "debt-guest-1",
    userId: "guest-user-session",
    walletId: "wallet-guest-2",
    wallet: GUEST_WALLETS[1],
    name: "Cho Tuấn Anh vay làm ăn",
    counterparty: "Tuấn Anh",
    type: "LOAN_RECEIVABLE" as const,
    method: "FIXED_ANNUITY" as const,
    status: "ACTIVE" as const,
    principal: "20000000",
    remainingPrincipal: "10000000",
    annualInterestRate: "6.0",
    termMonths: 10,
    startDate: `${currentYear}-01-15`,
    endDate: `${currentYear}-10-15`,
    notes: "Hợp đồng cho vay bạn thân hỗ trợ mở quán cafe",
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    metrics: {
      totalInstallments: 10,
      paidInstallments: 5,
      progressPercent: 50,
      totalPaidPrincipal: 10000000,
      totalPaidInterest: 550000,
      remainingPrincipal: 10000000,
      nextDueDate: `${currentYear}-${currentMonth}-15`,
      nextDueAmount: 2050000,
    },
    scheduleItems: [
      {
        id: "sch-1-1",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 1,
        dueDate: `${currentYear}-01-15`,
        principalDue: "2000000",
        interestDue: "100000",
        totalDue: "2100000",
        principalPaid: "2000000",
        interestPaid: "100000",
        remainingPrincipal: "18000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-01-15`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-2",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 2,
        dueDate: `${currentYear}-02-15`,
        principalDue: "2000000",
        interestDue: "90000",
        totalDue: "2090000",
        principalPaid: "2000000",
        interestPaid: "90000",
        remainingPrincipal: "16000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-02-15`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-3",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 3,
        dueDate: `${currentYear}-03-15`,
        principalDue: "2000000",
        interestDue: "80000",
        totalDue: "2080000",
        principalPaid: "2000000",
        interestPaid: "80000",
        remainingPrincipal: "14000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-03-15`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-4",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 4,
        dueDate: `${currentYear}-04-15`,
        principalDue: "2000000",
        interestDue: "70000",
        totalDue: "2070000",
        principalPaid: "2000000",
        interestPaid: "70000",
        remainingPrincipal: "12000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-04-15`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-5",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 5,
        dueDate: `${currentYear}-05-15`,
        principalDue: "2000000",
        interestDue: "60000",
        totalDue: "2060000",
        principalPaid: "2000000",
        interestPaid: "60000",
        remainingPrincipal: "10000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-05-15`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-6",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 6,
        dueDate: `${currentYear}-${currentMonth}-15`,
        principalDue: "2000000",
        interestDue: "50000",
        totalDue: "2050000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "8000000",
        status: "UPCOMING" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-7",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 7,
        dueDate: `${currentYear}-07-15`,
        principalDue: "2000000",
        interestDue: "40000",
        totalDue: "2040000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "6000000",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-8",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 8,
        dueDate: `${currentYear}-08-15`,
        principalDue: "2000000",
        interestDue: "30000",
        totalDue: "2030000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "4000000",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-9",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 9,
        dueDate: `${currentYear}-09-15`,
        principalDue: "2000000",
        interestDue: "20000",
        totalDue: "2020000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "2000000",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-1-10",
        debtContractId: "debt-guest-1",
        userId: "guest-user-session",
        period: 10,
        dueDate: `${currentYear}-10-15`,
        principalDue: "2000000",
        interestDue: "10000",
        totalDue: "2010000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "0",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
  {
    id: "debt-guest-2",
    userId: "guest-user-session",
    walletId: "wallet-guest-1",
    wallet: GUEST_WALLETS[0],
    name: "Trả góp MacBook M3 Pro",
    counterparty: "FPT Shop",
    type: "DEBT_PAYABLE" as const,
    method: "REDUCING_BALANCE" as const,
    status: "ACTIVE" as const,
    principal: "30000000",
    remainingPrincipal: "15000000",
    annualInterestRate: "0",
    termMonths: 6,
    startDate: `${currentYear}-02-01`,
    endDate: `${currentYear}-07-01`,
    notes: "Chương trình trả góp 0% qua thẻ tín dụng",
    isArchived: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    metrics: {
      totalInstallments: 6,
      paidInstallments: 3,
      progressPercent: 50,
      totalPaidPrincipal: 15000000,
      totalPaidInterest: 0,
      remainingPrincipal: 15000000,
      nextDueDate: `${currentYear}-${currentMonth}-25`,
      nextDueAmount: 5000000,
    },
    scheduleItems: [
      {
        id: "sch-2-1",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 1,
        dueDate: `${currentYear}-02-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "5000000",
        interestPaid: "0",
        remainingPrincipal: "25000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-02-25`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-2-2",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 2,
        dueDate: `${currentYear}-03-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "5000000",
        interestPaid: "0",
        remainingPrincipal: "20000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-03-25`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-2-3",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 3,
        dueDate: `${currentYear}-04-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "5000000",
        interestPaid: "0",
        remainingPrincipal: "15000000",
        status: "PAID" as const,
        paidDate: `${currentYear}-04-25`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-2-4",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 4,
        dueDate: `${currentYear}-${currentMonth}-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "10000000",
        status: "UPCOMING" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-2-5",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 5,
        dueDate: `${currentYear}-06-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "5000000",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "sch-2-6",
        debtContractId: "debt-guest-2",
        userId: "guest-user-session",
        period: 6,
        dueDate: `${currentYear}-07-25`,
        principalDue: "5000000",
        interestDue: "0",
        totalDue: "5000000",
        principalPaid: "0",
        interestPaid: "0",
        remainingPrincipal: "0",
        status: "SCHEDULED" as const,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
  },
];

const GUEST_RECURRING_TRANSACTIONS = [
  {
    id: "rec-1",
    description: "Spotify Premium",
    amount: "59000",
    frequency: "MONTHLY",
    isActive: true,
    nextRunAt: `${currentYear}-${currentMonth}-25`,
    walletId: "wallet-guest-2",
    wallet: GUEST_WALLETS[1],
    categoryId: "cat-sub-8",
    category: { id: "cat-sub-8", name: "Giải trí & Tiện ích", color: "#EC4899", icon: "receipt" },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const TOTAL_GUEST_WALLET_BALANCE = GUEST_WALLETS.reduce(
  (sum, w) => sum + Number(w.balance),
  0,
);

function resolveScopeFactor(params?: Record<string, string | undefined>): number {
  const walletId = params?.walletId;
  if (walletId) {
    const matched = GUEST_WALLETS.find((w) => w.id === walletId);
    if (matched && TOTAL_GUEST_WALLET_BALANCE > 0) {
      return Math.max(0.15, Math.min(1, Number(matched.balance) / TOTAL_GUEST_WALLET_BALANCE));
    }
  }
  const scope = params?.spendingScope;
  if (scope === "PERSONAL") return 0.78;
  if (scope === "SHARED") return 0.22;
  return 1;
}

function resolveFilteredWallets(params?: Record<string, string | undefined>) {
  if (params?.walletId) {
    return GUEST_WALLETS.filter((w) => w.id === params.walletId);
  }
  if (params?.spendingScope === "PERSONAL") {
    return GUEST_WALLETS.filter((w) => !w.isShared);
  }
  if (params?.spendingScope === "SHARED") {
    return GUEST_WALLETS.filter((w) => w.isShared);
  }
  return GUEST_WALLETS;
}

function buildGuestCashFlow(params?: Record<string, string | undefined>) {
  const preset = (params?.period || "MONTH").toUpperCase();
  const factor = resolveScopeFactor(params);
  const scale = (v: number) => Math.round(v * factor);

  let granularity: "HOUR" | "DAY" | "MONTH" = "DAY";
  let from = startOfMonthStr;
  let to = endOfMonthStr;
  const series: Array<{
    from: string;
    to: string;
    metricsByCurrency: Array<{
      currency: string;
      income: string;
      expense: string;
      netCashFlow: string;
      transactionCount: number;
    }>;
  }> = [];

  const pushPoint = (pointFrom: string, pointTo: string, income: number, expense: number, txCount: number) => {
    const inc = scale(income);
    const exp = scale(expense);
    series.push({
      from: pointFrom,
      to: pointTo,
      metricsByCurrency: [
        {
          currency: "VND",
          income: String(inc),
          expense: String(exp),
          netCashFlow: String(inc - exp),
          transactionCount: txCount,
        },
      ],
    });
  };

  if (preset === "DAY") {
    granularity = "HOUR";
    from = `${todayStr}T00:00:00Z`;
    to = `${todayStr}T23:59:59Z`;
    const hours = [8, 10, 12, 14, 16, 18, 20, 22];
    const incomes = [0, 0, 0, 450000, 0, 0, 0, 0];
    const expenses = [55000, 35000, 115000, 65000, 90000, 280000, 145000, 45000];
    const counts = [1, 1, 2, 1, 1, 2, 1, 1];
    hours.forEach((h, i) => {
      const hh = String(h).padStart(2, "0");
      pushPoint(`${todayStr}T${hh}:00:00Z`, `${todayStr}T${hh}:59:59Z`, incomes[i], expenses[i], counts[i]);
    });
  } else if (preset === "WEEK") {
    granularity = "DAY";
    const utcDay = now.getUTCDay();
    const diffToMonday = (utcDay + 6) % 7;
    const monday = addUtcDays(now, -diffToMonday);
    const incomes = [0, 850000, 0, 0, 4500000, 0, 0];
    const expenses = [245000, 180000, 310000, 225000, 690000, 920000, 540000];
    const counts = [2, 2, 3, 2, 3, 4, 2];
    for (let i = 0; i < 7; i++) {
      const d = formatUtcDate(addUtcDays(monday, i));
      pushPoint(`${d}T00:00:00Z`, `${d}T23:59:59Z`, incomes[i], expenses[i], counts[i]);
    }
    from = `${formatUtcDate(monday)}T00:00:00Z`;
    to = `${formatUtcDate(addUtcDays(monday, 6))}T23:59:59Z`;
  } else if (preset === "YEAR") {
    granularity = "MONTH";
    const incomes = [26000000, 38500000, 26000000, 27500000, 26000000, 32500000, 27000000, 26500000, 29000000, 27500000, 28500000, 39000000];
    const expenses = [14200000, 18900000, 11800000, 12400000, 13100000, 15600000, 12800000, 13500000, 12100000, 12900000, 14600000, 17800000];
    const counts = [24, 31, 20, 21, 22, 26, 22, 23, 19, 21, 25, 29];
    for (let m = 0; m < 12; m++) {
      const start = formatUtcDate(new Date(Date.UTC(currentYear, m, 1)));
      const end = formatUtcDate(new Date(Date.UTC(currentYear, m + 1, 0)));
      pushPoint(`${start}T00:00:00Z`, `${end}T23:59:59Z`, incomes[m], expenses[m], counts[m]);
    }
    from = `${currentYear}-01-01T00:00:00Z`;
    to = `${currentYear}-12-31T23:59:59Z`;
  } else if (preset === "CUSTOM" && params?.dateFrom && params?.dateTo) {
    granularity = "DAY";
    const startMs = new Date(params.dateFrom).getTime();
    const endMs = new Date(params.dateTo).getTime();
    const safeStart = Number.isFinite(startMs) ? startMs : now.getTime() - 14 * 86400000;
    const safeEnd = Number.isFinite(endMs) && endMs > safeStart ? endMs : safeStart + 14 * 86400000;
    const steps = 8;
    const incomes = [14000000, 0, 0, 2500000, 0, 0, 1800000, 0];
    const expenses = [680000, 420000, 890000, 510000, 1150000, 640000, 780000, 490000];
    const counts = [2, 2, 3, 2, 3, 2, 3, 1];
    for (let i = 0; i < steps; i++) {
      const t = safeStart + ((safeEnd - safeStart) * i) / (steps - 1);
      const d = formatUtcDate(new Date(t));
      pushPoint(`${d}T00:00:00Z`, `${d}T23:59:59Z`, incomes[i], expenses[i], counts[i]);
    }
    from = new Date(safeStart).toISOString();
    to = new Date(safeEnd).toISOString();
  } else {
    // MONTH default: 12 evenly distributed points across current month
    granularity = "DAY";
    const lastDay = new Date(Date.UTC(currentYear, currentMonthIdx + 1, 0)).getUTCDate();
    const pointCount = 12;
    const incomes = [0, 26000000, 0, 0, 0, 6500000, 0, 0, 0, 1200000, 0, 0];
    const expenses = [480000, 620000, 890000, 540000, 1450000, 1120000, 1360000, 690000, 1290000, 920000, 735000, 580000];
    const counts = [2, 2, 1, 1, 2, 2, 1, 1, 2, 2, 1, 1];
    for (let i = 0; i < pointCount; i++) {
      const day = Math.max(1, Math.min(lastDay, Math.round(1 + ((lastDay - 1) * i) / (pointCount - 1))));
      const d = monthDayStr(day);
      pushPoint(`${d}T00:00:00Z`, `${d}T23:59:59Z`, incomes[i], expenses[i], counts[i]);
    }
  }

  let totalIncome = 0;
  let totalExpense = 0;
  let totalCount = 0;
  for (const pt of series) {
    const m = pt.metricsByCurrency[0];
    totalIncome += Number(m.income);
    totalExpense += Number(m.expense);
    totalCount += m.transactionCount;
  }

  return {
    period: {
      preset: preset as "DAY" | "WEEK" | "MONTH" | "YEAR" | "CUSTOM",
      from,
      to,
      timeZone: "Asia/Ho_Chi_Minh" as const,
      generatedAt: new Date().toISOString(),
    },
    granularity,
    totalsByCurrency: [
      {
        currency: "VND",
        income: String(totalIncome),
        expense: String(totalExpense),
        netCashFlow: String(totalIncome - totalExpense),
        transactionCount: totalCount,
      },
    ],
    series,
  };
}

function buildGuestSpendingByCategory(params?: Record<string, string | undefined>) {
  const cashFlow = buildGuestCashFlow(params);
  const totalExpense = Number(cashFlow.totalsByCurrency[0]?.expense || 0);
  const specs = [
    { id: "cat-expense-1", name: "Ăn uống", icon: "utensils", color: "#F59E0B", pct: 32.5, tx: 5 },
    { id: "cat-expense-4", name: "Mua sắm", icon: "shopping-bag", color: "#8B5CF6", pct: 21.5, tx: 3 },
    { id: "cat-expense-5", name: "Giải trí & Du lịch", icon: "film", color: "#06B6D4", pct: 15.0, tx: 3 },
    { id: "cat-expense-3", name: "Hóa đơn & Tiện ích", icon: "receipt", color: "#EC4899", pct: 13.5, tx: 3 },
    { id: "cat-expense-6", name: "Sức khỏe & Giáo dục", icon: "heart", color: "#10B981", pct: 10.0, tx: 2 },
    { id: "cat-expense-2", name: "Di chuyển", icon: "car", color: "#3B82F6", pct: 7.5, tx: 2 },
  ];

  let allocated = 0;
  const categories = specs.map((spec, idx) => {
    const amount = idx === specs.length - 1
      ? Math.max(0, totalExpense - allocated)
      : Math.round((totalExpense * spec.pct) / 100);
    allocated += amount;
    return {
      category: { id: spec.id, name: spec.name, icon: spec.icon, color: spec.color },
      amount: String(amount),
      percentage: spec.pct.toFixed(1),
      transactionCount: spec.tx,
    };
  });

  return {
    period: cashFlow.period,
    currencies: [
      {
        currency: "VND",
        totalExpense: String(totalExpense),
        transactionCount: categories.reduce((s, c) => s + c.transactionCount, 0),
        categories,
      },
    ],
  };
}

function buildGuestOverview(params?: Record<string, string | undefined>) {
  const cashFlow = buildGuestCashFlow(params);
  const total = cashFlow.totalsByCurrency[0];
  const income = Number(total.income);
  const expense = Number(total.expense);
  const net = income - expense;
  const wallets = resolveFilteredWallets(params);
  const balance = wallets.reduce((sum, w) => sum + Number(w.balance), 0);

  return {
    period: cashFlow.period,
    metricsByCurrency: [
      {
        currency: "VND",
        income: String(income),
        expense: String(expense),
        netCashFlow: String(net),
        transactionCount: total.transactionCount,
        currentBalance: String(balance),
        savingsRate: income > 0 ? ((net / income) * 100).toFixed(1) : "0.0",
        expenseToIncomeRatio: income > 0 ? ((expense / income) * 100).toFixed(1) : "0.0",
      },
    ],
    wallets: {
      totalWallets: wallets.length,
      archivedWallets: 0,
      items: wallets,
    },
    budgets: {
      totalBudgets: GUEST_BUDGETS.length,
      byType: [
        {
          currency: "VND",
          type: "CATEGORY",
          budgetCount: GUEST_BUDGETS.length,
          budgetAmount: "11700000",
          spentAmount: "8380000",
          remainingAmount: "3320000",
          usagePercentage: "71.62",
          onTrackCount: 2,
          nearLimitCount: 1,
          exceededCount: 1,
        },
      ],
    },
    savingGoals: {
      totalGoals: GUEST_SAVING_GOALS.length,
      activeCount: 2,
      pausedCount: 0,
      completedCount: 1,
      byCurrency: [
        {
          currency: "VND",
          targetAmount: "77000000",
          savedAmount: "56500000",
          remainingAmount: "20500000",
          contributedInPeriod: "9000000",
          progressPercentage: "73.38",
        },
      ],
    },
  };
}

const GUEST_BUDGET_PERFORMANCE = {
  period: {
    preset: "MONTH",
    from: startOfMonthStr,
    to: endOfMonthStr,
    timeZone: "Asia/Ho_Chi_Minh",
    generatedAt: new Date().toISOString(),
  },
  summary: {
    totalBudgets: 4,
    byType: [
      {
        currency: "VND",
        type: "CATEGORY",
        budgetCount: 4,
        budgetAmount: "11700000",
        spentAmount: "8380000",
        remainingAmount: "3320000",
        usagePercentage: "71.62",
        onTrackCount: 2,
        nearLimitCount: 1,
        exceededCount: 1,
      },
    ],
  },
  budgets: [
    {
      id: "budget-guest-3",
      name: "Giải trí & Du lịch",
      type: "CATEGORY",
      currency: "VND",
      period: "MONTHLY",
      category: { id: "cat-expense-5", name: "Giải trí & Du lịch", icon: "film", color: "#06B6D4" },
      budgetAmount: "1500000",
      spentAmount: "1710000",
      remainingAmount: "-210000",
      usagePercentage: "114.00",
      transactionCount: 3,
      status: "EXCEEDED",
      reportFrom: startOfMonthStr,
      reportTo: endOfMonthStr,
      budgetFrom: startOfMonthStr,
      budgetTo: endOfMonthStr,
      isArchived: false,
    },
    {
      id: "budget-guest-2",
      name: "Hạn mức Mua sắm cá nhân",
      type: "CATEGORY",
      currency: "VND",
      period: "MONTHLY",
      category: { id: "cat-expense-4", name: "Mua sắm", icon: "shopping-bag", color: "#8B5CF6" },
      budgetAmount: "3000000",
      spentAmount: "2650000",
      remainingAmount: "350000",
      usagePercentage: "88.33",
      transactionCount: 2,
      status: "NEAR_LIMIT",
      reportFrom: startOfMonthStr,
      reportTo: endOfMonthStr,
      budgetFrom: startOfMonthStr,
      budgetTo: endOfMonthStr,
      isArchived: false,
    },
    {
      id: "budget-guest-1",
      name: "Ngân sách Ăn uống tháng này",
      type: "CATEGORY",
      currency: "VND",
      period: "MONTHLY",
      category: { id: "cat-expense-1", name: "Ăn uống", icon: "utensils", color: "#F59E0B" },
      budgetAmount: "6000000",
      spentAmount: "3480000",
      remainingAmount: "2520000",
      usagePercentage: "58.00",
      transactionCount: 5,
      status: "ON_TRACK",
      reportFrom: startOfMonthStr,
      reportTo: endOfMonthStr,
      budgetFrom: startOfMonthStr,
      budgetTo: endOfMonthStr,
      isArchived: false,
    },
    {
      id: "budget-guest-4",
      name: "Hạn mức Di chuyển",
      type: "CATEGORY",
      currency: "VND",
      period: "MONTHLY",
      category: { id: "cat-expense-2", name: "Di chuyển", icon: "car", color: "#3B82F6" },
      budgetAmount: "1200000",
      spentAmount: "540000",
      remainingAmount: "660000",
      usagePercentage: "45.00",
      transactionCount: 2,
      status: "ON_TRACK",
      reportFrom: startOfMonthStr,
      reportTo: endOfMonthStr,
      budgetFrom: startOfMonthStr,
      budgetTo: endOfMonthStr,
      isArchived: false,
    },
  ],
};

const GUEST_DISCOVERED_SUBSCRIPTIONS = [
  {
    merchantName: "Netflix Ultra HD",
    categoryName: "Streaming & Phim ảnh",
    categoryId: "cat-sub-12",
    currency: "VND",
    averageAmount: "220000",
    latestAmount: "260000",
    frequency: "MONTHLY" as const,
    occurrenceCount: 6,
    firstObservedAt: `${daysAgoStr(160)}T00:00:00Z`,
    lastObservedAt: `${daysAgoStr(10)}T00:00:00Z`,
    nextExpectedAt: `${formatUtcDate(addUtcDays(now, 20))}T00:00:00Z`,
    confidenceScore: 0.96,
    isPriceDrift: true,
    priceDriftPercentage: 18.2,
    isLinkedToReminder: false,
    isLinkedToSchedule: false,
  },
  {
    merchantName: "Internet FPT Cáp quang",
    categoryName: "Internet & 4G",
    categoryId: "cat-sub-8",
    currency: "VND",
    averageAmount: "240000",
    latestAmount: "240000",
    frequency: "MONTHLY" as const,
    occurrenceCount: 12,
    firstObservedAt: `${daysAgoStr(330)}T00:00:00Z`,
    lastObservedAt: `${daysAgoStr(22)}T00:00:00Z`,
    nextExpectedAt: `${formatUtcDate(addUtcDays(now, 8))}T00:00:00Z`,
    confidenceScore: 0.99,
    isPriceDrift: false,
    priceDriftPercentage: null,
    isLinkedToReminder: true,
    isLinkedToSchedule: true,
  },
  {
    merchantName: "Spotify Premium",
    categoryName: "Streaming & Phim ảnh",
    categoryId: "cat-sub-12",
    currency: "VND",
    averageAmount: "59000",
    latestAmount: "59000",
    frequency: "MONTHLY" as const,
    occurrenceCount: 9,
    firstObservedAt: `${daysAgoStr(240)}T00:00:00Z`,
    lastObservedAt: `${daysAgoStr(3)}T00:00:00Z`,
    nextExpectedAt: `${formatUtcDate(addUtcDays(now, 27))}T00:00:00Z`,
    confidenceScore: 0.98,
    isPriceDrift: false,
    priceDriftPercentage: null,
    isLinkedToReminder: false,
    isLinkedToSchedule: true,
  },
  {
    merchantName: "iCloud+ 50GB",
    categoryName: "Internet & 4G",
    categoryId: "cat-sub-8",
    currency: "VND",
    averageAmount: "19000",
    latestAmount: "19000",
    frequency: "MONTHLY" as const,
    occurrenceCount: 10,
    firstObservedAt: `${daysAgoStr(270)}T00:00:00Z`,
    lastObservedAt: `${daysAgoStr(14)}T00:00:00Z`,
    nextExpectedAt: `${formatUtcDate(addUtcDays(now, 16))}T00:00:00Z`,
    confidenceScore: 0.97,
    isPriceDrift: false,
    priceDriftPercentage: null,
    isLinkedToReminder: false,
    isLinkedToSchedule: false,
  },
];

const GUEST_NOTIFICATIONS = [
  {
    id: "notif-guest-1",
    type: "BUDGET_EXCEEDED" as const,
    priority: "CRITICAL" as const,
    title: "Vượt hạn mức Giải trí & Du lịch",
    message: "Bạn đã chi 1.710.000đ / 1.500.000đ (114%) cho danh mục Giải trí & Du lịch trong kỳ này.",
    channels: ["IN_APP" as const],
    data: { budgetId: "budget-guest-3" },
    actionUrl: "/budgets",
    sourceType: "BUDGET" as const,
    sourceId: "budget-guest-3",
    readAt: null,
    expiresAt: null,
    createdAt: `${daysAgoStr(0)}T08:15:00Z`,
    updatedAt: `${daysAgoStr(0)}T08:15:00Z`,
    deliveries: [],
  },
  {
    id: "notif-guest-2",
    type: "BUDGET_NEAR_LIMIT" as const,
    priority: "HIGH" as const,
    title: "Ngân sách Mua sắm chạm 88%",
    message: "Hạn mức Mua sắm cá nhân còn lại 350.000đ. Hãy cân nhắc trước khi mua sắm thêm.",
    channels: ["IN_APP" as const],
    data: { budgetId: "budget-guest-2" },
    actionUrl: "/budgets",
    sourceType: "BUDGET" as const,
    sourceId: "budget-guest-2",
    readAt: null,
    expiresAt: null,
    createdAt: `${daysAgoStr(1)}T14:30:00Z`,
    updatedAt: `${daysAgoStr(1)}T14:30:00Z`,
    deliveries: [],
  },
  {
    id: "notif-guest-3",
    type: "UNUSUAL_TRANSACTION" as const,
    priority: "HIGH" as const,
    title: "Phát hiện chi tiêu bất thường",
    message: "Giao dịch 'Du lịch cuối tuần' 1.450.000đ cao hơn 2.6× mức trung vị danh mục Giải trí.",
    channels: ["IN_APP" as const],
    data: { transactionId: "tx-guest-11" },
    actionUrl: "/transactions",
    sourceType: "TRANSACTION" as const,
    sourceId: "tx-guest-11",
    readAt: null,
    expiresAt: null,
    createdAt: `${daysAgoStr(2)}T19:00:00Z`,
    updatedAt: `${daysAgoStr(2)}T19:00:00Z`,
    deliveries: [],
  },
  {
    id: "notif-guest-4",
    type: "DEBT_PAYMENT_DUE" as const,
    priority: "NORMAL" as const,
    title: "Sắp đến kỳ thu nợ Tuấn Anh",
    message: "Kỳ 6/10 trị giá 2.050.000đ sẽ đến hạn vào ngày 15 tháng này.",
    channels: ["IN_APP" as const],
    data: { debtId: "debt-guest-1" },
    actionUrl: "/debts",
    sourceType: "DEBT" as const,
    sourceId: "debt-guest-1",
    readAt: `${daysAgoStr(3)}T10:00:00Z`,
    expiresAt: null,
    createdAt: `${daysAgoStr(4)}T09:00:00Z`,
    updatedAt: `${daysAgoStr(3)}T10:00:00Z`,
    deliveries: [],
  },
  {
    id: "notif-guest-5",
    type: "SAVING_GOAL_NEAR_TARGET" as const,
    priority: "LOW" as const,
    title: "Sắp hoàn thành Quỹ dự phòng",
    message: "Quỹ dự phòng khẩn cấp đã đạt 70% (35.000.000 / 50.000.000đ). Tiếp tục phát huy!",
    channels: ["IN_APP" as const],
    data: { savingGoalId: "goal-guest-2" },
    actionUrl: "/saving-goals",
    sourceType: "SAVING_GOAL" as const,
    sourceId: "goal-guest-2",
    readAt: `${daysAgoStr(5)}T12:00:00Z`,
    expiresAt: null,
    createdAt: `${daysAgoStr(5)}T08:00:00Z`,
    updatedAt: `${daysAgoStr(5)}T12:00:00Z`,
    deliveries: [],
  },
];

const GUEST_AI_INSIGHTS = {
  summary: "Tình hình tài chính trong kỳ của bạn tương đối ổn định với tỷ lệ tiết kiệm đạt 63%. Chi tiêu cho nhóm 'Ăn uống' đang chiếm tỷ trọng lớn nhất (54%), cần lưu ý hạn mức ngân sách mua sắm đang ở ngưỡng cảnh báo.",
  trends: [
    {
      title: "Chi tiêu ăn uống có xu hướng tăng nhẹ cuối tuần",
      direction: "UP" as const,
      description: "Các giao dịch ăn ngoài tập trung vào tối thứ 6 và thứ 7 với giá trị trung bình cao hơn 35% ngày thường.",
      evidence: "Phân tích các giao dịch ăn uống trong tháng qua",
    },
    {
      title: "Duy trì thói quen tích lũy đều đặn",
      direction: "STABLE" as const,
      description: "Bạn đã đóng góp đúng hạn vào Quỹ du lịch Đà Lạt và Quỹ dự phòng khẩn cấp.",
      evidence: "2 giao dịch tích lũy đạt 100% kế hoạch tháng",
    },
  ],
  anomalies: [
    {
      title: "Ngân sách Mua sắm chạm mức 88%",
      severity: "HIGH" as const,
      description: "Bạn đã tiêu 2.650.000đ trên hạn mức 3.000.000đ khi mới qua nửa tháng.",
      evidence: "Giao dịch mua sắm áo khoác 1.250.000đ ngày 15",
    },
    {
      title: "Khoản cho vay sắp đến hạn",
      severity: "MEDIUM" as const,
      description: "Kỳ thanh toán 2.050.000đ của Tuấn Anh sẽ đến hạn vào ngày 15.",
      evidence: "Hợp đồng Cho Tuấn Anh vay làm ăn - kỳ 6/10",
    },
  ],
  recommendations: [
    {
      title: "Hạn chế chi tiêu mua sắm cá nhân",
      priority: "HIGH" as const,
      description: "Tạm dừng các khoản mua sắm không thiết yếu trong 2 tuần tới để không vượt ngân sách tháng.",
    },
    {
      title: "Tối ưu hóa số dư ví tiền mặt",
      priority: "MEDIUM" as const,
      description: "Chuyển bớt 3.000.000đ tiền mặt nhàn rỗi vào Techcombank để quản lý an toàn và chi tiêu tập trung hơn.",
    },
  ],
};

const GUEST_AI_RECOMMENDATIONS = {
  summary: "Dựa trên mô hình dòng tiền và dữ liệu chi tiêu mẫu, FinWise đề xuất một số điều chỉnh ngân sách và mục tiêu tích lũy nhằm củng cố an toàn tài chính.",
  budgetRecommendations: [
    {
      categoryName: "Mua sắm",
      currency: "VND",
      suggestedLimit: "3500000",
      rationale: "Tăng hạn mức thêm 500.000đ từ tháng sau để phản ánh đúng nhu cầu thực tế và tránh báo động giả.",
    },
    {
      categoryName: "Ăn uống",
      currency: "VND",
      suggestedLimit: "5500000",
      rationale: "Tối ưu 500.000đ từ việc tự nấu ăn thêm 2 bữa/tuần.",
    },
  ],
  savingRecommendations: [
    {
      goalName: "Quỹ dự phòng khẩn cấp",
      currency: "VND",
      suggestedMonthlyContribution: "3000000",
      rationale: "Duy trì tốc độ tích lũy để hoàn thành mục tiêu 50.000.000đ trước giữa năm sau.",
    },
  ],
  actions: [
    {
      title: "Thiết lập nhắc nhở chi tiêu hàng ngày",
      priority: "MEDIUM" as const,
      description: "Ghi chép giao dịch ngay sau khi phát sinh giúp kiểm soát dòng tiền chính xác hơn.",
    },
  ],
};

const GUEST_AI_CHAT = {
  answer: "Chào bạn! Trong chế độ Dùng thử, tôi thấy tổng tài sản hiện tại của bạn là khoảng 158.700.000 VNĐ. Dòng tiền tháng này dương 7.600.000 VNĐ với tỷ lệ tích lũy tốt. Bạn có câu hỏi cụ thể nào về ngân sách hay mục tiêu tiết kiệm không?",
  highlights: [
    "Tổng tài sản ròng: 158.700.000 VNĐ",
    "Tỷ lệ tiết kiệm đạt 63% mục tiêu",
    "Khoản nợ/cho vay đang được quản lý đúng hạn",
  ],
  caveats: [
    "Đây là dữ liệu mẫu trải nghiệm trong chế độ Guest",
  ],
  suggestedActions: [
    "Xem phân tích chi tiêu chi tiết",
    "Kiểm tra ngân sách mua sắm",
    "Đăng nhập để đồng bộ dữ liệu thật",
  ],
};

const GUEST_SAVINGS = [
  {
    id: "savings-guest-1",
    userId: "guest-user-session",
    walletId: "wallet-guest-savings-1",
    walletName: "Sổ Tiết Kiệm VCB 6T",
    bankName: "Vietcombank",
    accountNumber: "STK-987211",
    principalAmount: "50000000",
    interestRate: "4.8",
    termMonths: 6,
    startDate: `${currentYear}-01-15`,
    maturityDate: `${currentYear}-07-15`,
    estimatedInterest: "1200000",
    rolloverMethod: "ROLLOVER_ALL",
    targetWalletId: "wallet-guest-2",
    status: "ACTIVE",
    isDueSoon: false,
    accrued: {
      accruedInterest: "650000",
      progressPercentage: 54,
      elapsedDays: 98,
      totalDays: 181,
      remainingDays: 83,
    },
    rolloverCount: 0,
    color: "#0F766E",
    notes: "Tiết kiệm tích lũy định kỳ",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "savings-guest-2",
    userId: "guest-user-session",
    walletId: "wallet-guest-savings-2",
    walletName: "Sổ Tiết Kiệm TCB 12T",
    bankName: "Techcombank",
    accountNumber: "STK-112345",
    principalAmount: "100000000",
    interestRate: "5.5",
    termMonths: 12,
    startDate: `${currentYear - 1}-10-20`,
    maturityDate: `${currentYear}-10-20`,
    estimatedInterest: "5500000",
    rolloverMethod: "ROLLOVER_PRINCIPAL",
    targetWalletId: "wallet-guest-2",
    status: "ACTIVE",
    isDueSoon: true,
    accrued: {
      accruedInterest: "5420000",
      progressPercentage: 98,
      elapsedDays: 360,
      totalDays: 365,
      remainingDays: 5,
    },
    rolloverCount: 1,
    color: "#DC2626",
    notes: "Sổ tiết kiệm dự phòng",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function makeMeta(total: number, page = 1, limit = 100) {
  return {
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function handleGuestRequest(config: InternalAxiosRequestConfig): AxiosResponse {
  const url = config.url || "";
  const method = (config.method || "get").toLowerCase();

  let responseData: unknown = {
    success: true,
    data: [],
    items: [],
    meta: makeMeta(0),
    message: "OK",
  };

  if (method === "get") {
    if (url.includes("/auth/me")) {
      responseData = { success: true, data: GUEST_USER };
    } else if (url.includes("/wallets/invitations/preview/")) {
      responseData = {
        success: true,
        data: {
          walletId: "wallet-guest-shared",
          walletName: "Quỹ Chung Gia Đình",
          inviterName: GUEST_USER.fullName,
          inviterAvatar: GUEST_USER.avatarUrl,
          role: "MEMBER",
          activeMemberCount: 2,
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
        },
      };
    } else if (url.includes("/analytics")) {
      responseData = { success: true, data: GUEST_SHARED_ANALYTICS };
    } else if (url.includes("/members")) {
      responseData = { success: true, data: GUEST_MEMBERS };
    } else if (url.includes("/invitations")) {
      responseData = { success: true, data: [] };
    } else if (url.includes("/wallets") && !url.match(/\/wallets\/[^/?]+$/)) {
      const scope = config.params?.spendingScope;
      let filtered = GUEST_WALLETS;
      if (scope === "PERSONAL") filtered = GUEST_WALLETS.filter((w) => !w.isShared);
      else if (scope === "SHARED") filtered = GUEST_WALLETS.filter((w) => w.isShared);
      responseData = {
        success: true,
        data: [...filtered],
        items: [...filtered],
        meta: makeMeta(filtered.length, 1, 100),
      };
    } else if (url.match(/\/wallets\/[^/?]+$/)) {
      const id = url.split("/wallets/")[1]?.split("?")[0];
      const wallet = GUEST_WALLETS.find((w) => w.id === id) || GUEST_WALLETS[0];
      responseData = { success: true, data: wallet };
    } else if (url.includes("/categories/tree") || url.includes("/categories")) {
      responseData = { success: true, data: GUEST_CATEGORIES, items: GUEST_CATEGORIES };
    } else if (url.includes("/transactions") && !url.match(/\/transactions\/[^/?]+$/)) {
      responseData = {
        success: true,
        data: [...GUEST_TRANSACTIONS],
        items: [...GUEST_TRANSACTIONS],
        meta: makeMeta(GUEST_TRANSACTIONS.length, 1, 20),
        pagination: makeMeta(GUEST_TRANSACTIONS.length, 1, 20),
      };
    } else if (url.match(/\/transactions\/[^/?]+$/)) {
      const id = url.split("/transactions/")[1]?.split("?")[0];
      const tx = GUEST_TRANSACTIONS.find((t) => t.id === id) || GUEST_TRANSACTIONS[0];
      responseData = { success: true, data: tx };
    } else if (url.includes("/transfers") && !url.match(/\/transfers\/[^/?]+$/)) {
      responseData = {
        success: true,
        data: GUEST_TRANSFERS,
        items: GUEST_TRANSFERS,
        meta: makeMeta(GUEST_TRANSFERS.length, 1, 20),
      };
    } else if (url.match(/\/transfers\/[^/?]+$/)) {
      const id = url.split("/transfers/")[1]?.split("?")[0];
      const tr = GUEST_TRANSFERS.find((t) => t.id === id) || GUEST_TRANSFERS[0];
      responseData = { success: true, data: tr };
    } else if (url.includes("/budgets") && !url.match(/\/budgets\/[^/?]+$/)) {
      responseData = {
        success: true,
        data: GUEST_BUDGETS,
        items: GUEST_BUDGETS,
        meta: makeMeta(GUEST_BUDGETS.length, 1, 20),
      };
    } else if (url.includes("/budgets/") && url.includes("/series")) {
      responseData = { success: true, data: GUEST_BUDGETS };
    } else if (url.match(/\/budgets\/[^/?]+$/)) {
      const id = url.split("/budgets/")[1]?.split("?")[0];
      const b = GUEST_BUDGETS.find((bg) => bg.id === id) || GUEST_BUDGETS[0];
      responseData = { success: true, data: b };
    } else if (url.includes("/saving-goals") && !url.match(/\/saving-goals\/[^/?]+$/)) {
      responseData = {
        success: true,
        data: GUEST_SAVING_GOALS,
        items: GUEST_SAVING_GOALS,
        meta: makeMeta(GUEST_SAVING_GOALS.length, 1, 20),
      };
    } else if (url.includes("/saving-goals/") && url.includes("/contributions")) {
      const goalId = url.split("/saving-goals/")[1]?.split("/contributions")[0] || "goal-guest-1";
      const list = GUEST_SAVING_CONTRIBUTIONS[goalId] || GUEST_SAVING_CONTRIBUTIONS["goal-guest-1"];
      responseData = {
        success: true,
        data: list,
        items: list,
        meta: makeMeta(list.length, 1, 20),
      };
    } else if (url.match(/\/saving-goals\/[^/?]+$/)) {
      const id = url.split("/saving-goals/")[1]?.split("?")[0];
      const goal = GUEST_SAVING_GOALS.find((g) => g.id === id) || GUEST_SAVING_GOALS[0];
      responseData = { success: true, data: goal };
    } else if (url.includes("/reports/overview")) {
      responseData = {
        success: true,
        data: buildGuestOverview(config.params as Record<string, string | undefined>),
      };
    } else if (url.includes("/reports/spending-by-category")) {
      responseData = {
        success: true,
        data: buildGuestSpendingByCategory(config.params as Record<string, string | undefined>),
      };
    } else if (url.includes("/reports/cash-flow")) {
      responseData = {
        success: true,
        data: buildGuestCashFlow(config.params as Record<string, string | undefined>),
      };
    } else if (url.includes("/reports/budget-performance")) {
      responseData = { success: true, data: GUEST_BUDGET_PERFORMANCE };
    } else if (url.includes("/notifications/unread-count")) {
      const unreadCount = GUEST_NOTIFICATIONS.filter((n) => !n.readAt).length;
      responseData = { success: true, data: { count: unreadCount } };
    } else if (url.includes("/notifications/settings")) {
      responseData = {
        success: true,
        data: {
          channels: ["IN_APP"],
          zaloBotChatId: null,
          budgetAlertsEnabled: true,
          savingGoalAlertsEnabled: true,
          reminderAlertsEnabled: true,
          unusualTxnAlertsEnabled: true,
        },
      };
    } else if (url.includes("/notifications")) {
      responseData = {
        success: true,
        data: GUEST_NOTIFICATIONS,
        items: GUEST_NOTIFICATIONS,
        meta: makeMeta(GUEST_NOTIFICATIONS.length, 1, 20),
      };
    } else if (url.includes("/reminders")) {
      responseData = { success: true, data: [], items: [], meta: makeMeta(0, 1, 20) };
    } else if (url.includes("/recurring-transactions")) {
      responseData = {
        success: true,
        data: GUEST_RECURRING_TRANSACTIONS,
        items: GUEST_RECURRING_TRANSACTIONS,
        meta: makeMeta(GUEST_RECURRING_TRANSACTIONS.length, 1, 20),
      };
    } else if (url.includes("/subscriptions/discover")) {
      responseData = {
        success: true,
        data: {
          totalDiscovered: GUEST_DISCOVERED_SUBSCRIPTIONS.length,
          items: GUEST_DISCOVERED_SUBSCRIPTIONS,
        },
      };
    } else if (url.includes("/reminders/daily-transaction")) {
      responseData = { success: true, data: { enabled: false } };
    } else if (url.includes("/forecast/simulations/presets")) {
      responseData = {
        success: true,
        data: [
          {
            id: "installment-loan",
            title: "Mua hàng trả góp",
            description: "Mô phỏng khoản thanh toán trả góp hàng tháng (VD: mua điện thoại, xe máy)",
            perturbations: [
              {
                type: "RECURRING_EXPENSE",
                name: "Khoản trả góp",
                amount: "3000000.00",
                startMonth: 1,
                durationMonths: 6,
              },
            ],
          },
          {
            id: "salary-increase",
            title: "Tăng thu nhập định kỳ",
            description: "Mô phỏng khi được tăng lương hoặc có thêm nguồn thu nhập phụ",
            perturbations: [
              {
                type: "RECURRING_INCOME",
                name: "Tăng lương",
                amount: "5000000.00",
                startMonth: 1,
                durationMonths: 12,
              },
            ],
          },
          {
            id: "one-time-purchase",
            title: "Khoản chi lớn đột xuất",
            description: "Mô phỏng khoản chi tiêu một lần trong các tháng tới (VD: du lịch, đóng học phí)",
            perturbations: [
              {
                type: "ONE_OFF_EXPENSE",
                name: "Chi phí lớn",
                amount: "15000000.00",
                targetMonth: 3,
              },
            ],
          },
        ],
      };
    } else if (url.includes("/forecast/budget-depletion")) {
      responseData = {
        success: true,
        data: {
          asOfDate: todayStr,
          currency: "VND",
          items: [
            {
              budgetId: "budget-guest-3",
              budgetName: "Giải trí & Du lịch",
              categoryName: "Giải trí & Du lịch",
              currency: "VND",
              budgetAmount: "1500000",
              spentAmount: "1710000",
              remainingAmount: "-210000",
              startDate: startOfMonthStr,
              endDate: endOfMonthStr,
              totalDays: 30,
              daysElapsed: 15,
              daysRemaining: 15,
              currentDailyBurn: "114000",
              recommendedDailySpend: "0",
              projectedTotalSpend: "3420000",
              projectedExhaustionDate: daysAgoStr(2),
              isExhaustionProjected: true,
              daysEarly: 17,
              riskLevel: "CRITICAL",
            },
            {
              budgetId: "budget-guest-2",
              budgetName: "Hạn mức Mua sắm cá nhân",
              categoryName: "Mua sắm",
              currency: "VND",
              budgetAmount: "3000000",
              spentAmount: "2650000",
              remainingAmount: "350000",
              startDate: startOfMonthStr,
              endDate: endOfMonthStr,
              totalDays: 30,
              daysElapsed: 15,
              daysRemaining: 15,
              currentDailyBurn: "176666",
              recommendedDailySpend: "23333",
              projectedTotalSpend: "5300000",
              projectedExhaustionDate: formatUtcDate(addUtcDays(now, 2)),
              isExhaustionProjected: true,
              daysEarly: 13,
              riskLevel: "HIGH",
            },
            {
              budgetId: "budget-guest-1",
              budgetName: "Ngân sách Ăn uống tháng này",
              categoryName: "Ăn uống",
              currency: "VND",
              budgetAmount: "6000000",
              spentAmount: "3480000",
              remainingAmount: "2520000",
              startDate: startOfMonthStr,
              endDate: endOfMonthStr,
              totalDays: 30,
              daysElapsed: 15,
              daysRemaining: 15,
              currentDailyBurn: "198000",
              recommendedDailySpend: "168000",
              projectedTotalSpend: "5940000",
              projectedExhaustionDate: null,
              isExhaustionProjected: false,
              daysEarly: null,
              riskLevel: "LOW",
            },
          ],
        },
      };
    } else if (url.includes("/forecast/runway") || url.includes("/forecast")) {
      const requestedHorizonDays = Number(config.params?.horizonDays) || 30;
      const startBal = 182200000;
      const dailyIncome = 1080000;
      const dailyExpense = 420000;
      const step = requestedHorizonDays <= 14
        ? 1
        : requestedHorizonDays <= 30
          ? 2
          : requestedHorizonDays <= 60
            ? 3
            : 5;
      const series: Array<{
        date: string;
        dayIndex: number;
        projectedBalance: string;
        lowerBound95: string;
        upperBound95: string;
      }> = [];

      let runningBal = startBal;
      let lastPayCycle = 0;
      for (let d = 0; d <= requestedHorizonDays; d += step) {
        if (d > 0) {
          runningBal -= step * dailyExpense;
          const wave = Math.round(Math.sin(d * 0.45) * 350000);
          runningBal += wave;
          const payCycle = Math.floor(d / 30);
          if (payCycle > lastPayCycle) {
            runningBal += (payCycle - lastPayCycle) * 26000000;
            lastPayCycle = payCycle;
          }
        }
        const ci = Math.round(Math.sqrt(d) * 1450000);
        series.push({
          date: formatUtcDate(addUtcDays(now, d)),
          dayIndex: d,
          projectedBalance: String(Math.round(runningBal)),
          lowerBound95: String(Math.round(runningBal - ci)),
          upperBound95: String(Math.round(runningBal + ci)),
        });
      }
      if (series[series.length - 1]?.dayIndex !== requestedHorizonDays) {
        const ci = Math.round(Math.sqrt(requestedHorizonDays) * 1450000);
        const endVal = Math.round(runningBal - (requestedHorizonDays - (series[series.length - 1]?.dayIndex || 0)) * dailyExpense);
        series.push({
          date: formatUtcDate(addUtcDays(now, requestedHorizonDays)),
          dayIndex: requestedHorizonDays,
          projectedBalance: String(endVal),
          lowerBound95: String(endVal - ci),
          upperBound95: String(endVal + ci),
        });
      }

      const endBal = Number(series[series.length - 1]?.projectedBalance || startBal);
      responseData = {
        success: true,
        data: {
          currency: "VND",
          walletId: null,
          currentBalance: String(startBal),
          horizonDays: requestedHorizonDays,
          dataSufficiency: "ROBUST",
          historicalDaysAnalyzed: 90,
          historicalTransactionCount: 48,
          metrics: {
            averageDailyIncome: String(dailyIncome),
            weightedDailyExpense: String(dailyExpense),
            netDailyBurnRate: String(dailyExpense - dailyIncome),
            projectedEndBalance: String(endBal),
            runwayDays: null,
            depletionDate: null,
            isDepletionProjected: false,
          },
          series,
        },
      };
    } else if (url.includes("/debts/preview")) {
      const sampleSummary = {
        principal: 20000000,
        totalInterest: 600000,
        totalPayment: 20600000,
        termMonths: 6,
      };
      const sampleInstallments = Array.from({ length: 6 }, (_, i) => ({
        period: i + 1,
        dueDate: `${currentYear}-${String(Math.min(12, ((now.getMonth() + i) % 12) + 1)).padStart(2, "0")}-15`,
        principalDue: 3333333,
        interestDue: Math.round(100000 - i * 15000),
        totalDue: 3333333 + Math.round(100000 - i * 15000),
        remainingPrincipal: Math.max(0, 20000000 - (i + 1) * 3333333),
      }));
      responseData = {
        success: true,
        data: {
          method: "FIXED_ANNUITY",
          summary: sampleSummary,
          installments: sampleInstallments,
        },
      };
    } else if (url.match(/\/debts\/[^/?]+$/)) {
      const id = url.split("/debts/")[1]?.split("?")[0];
      const debt = GUEST_DEBTS.find((d) => d.id === id) || GUEST_DEBTS[0];
      responseData = {
        success: true,
        data: debt,
      };
    } else if (url.includes("/debts")) {
      const params = (config.params || {}) as Record<string, string | undefined>;
      let filteredDebts = GUEST_DEBTS;
      if (params.type && params.type !== "all") {
        filteredDebts = GUEST_DEBTS.filter((d) => d.type === params.type);
      }
      responseData = {
        success: true,
        data: filteredDebts,
        items: filteredDebts,
        summary: {
          totalBorrowing: 15000000,
          totalLending: 10000000,
        },
        meta: makeMeta(filteredDebts.length, 1, 50),
      };
    } else if (url.includes("/ai-assistant/insights")) {
      responseData = { success: true, data: GUEST_AI_INSIGHTS };
    } else if (url.includes("/ai-assistant/recommendations")) {
      responseData = { success: true, data: GUEST_AI_RECOMMENDATIONS };
    } else if (url.includes("/ai-assistant/chat")) {
      responseData = { success: true, data: GUEST_AI_CHAT };
    } else if (url.includes("/zalo-bot/link-status")) {
      responseData = { success: true, data: { linked: false, zaloBotChatId: null } };
    } else if (url.includes("/preview-early-withdrawal")) {
      const id = url.split("/savings/")[1]?.split("/preview-early-withdrawal")[0];
      const deposit = GUEST_SAVINGS.find((s) => s.id === id) || GUEST_SAVINGS[0];
      const principal = Number(deposit.principalAmount) || 50000000;
      const termRate = Number(deposit.interestRate) || 4.8;
      const nonTermRate = 0.2;
      const sDate = new Date(deposit.startDate);
      const nowTime = new Date();
      const actualDays = Math.max(1, Math.round((nowTime.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));
      const fullTermEst = Math.round((principal * (termRate / 100) * (deposit.termMonths * 30)) / 365);
      const actualInterestReceived = Math.round((principal * (nonTermRate / 100) * actualDays) / 365);
      const interestLost = Math.max(0, fullTermEst - actualInterestReceived);
      responseData = {
        success: true,
        data: {
          principalAmount: String(principal),
          startDate: deposit.startDate,
          withdrawalDate: todayStr,
          actualDays,
          nonTermRate: "0.20",
          estimatedTermInterest: String(fullTermEst),
          actualInterestReceived: String(actualInterestReceived),
          interestLost: String(interestLost),
          totalReceived: String(principal + actualInterestReceived),
        },
      };
    } else if (url.match(/\/savings\/[^/?]+$/)) {
      const id = url.split("/savings/")[1]?.split("?")[0];
      const deposit = GUEST_SAVINGS.find((s) => s.id === id) || GUEST_SAVINGS[0];
      responseData = { success: true, data: deposit };
    } else if (url.includes("/savings")) {
      responseData = {
        success: true,
        data: GUEST_SAVINGS,
        summary: {
          totalPrincipal: "150000000",
          totalEstimatedInterest: "6700000",
          totalAccruedInterest: "6070000",
          activeCount: 2,
          dueSoonCount: 1,
          settledCount: 0,
        },
        meta: makeMeta(GUEST_SAVINGS.length, 1, 50),
      };
    } else if (url.includes("/auth/sessions")) {
      responseData = { success: true, data: [], items: [], meta: makeMeta(0, 1, 20) };
    } else {
      responseData = {
        success: true,
        data: [],
        items: [],
        meta: makeMeta(0, 1, 20),
      };
    }
  } else {
    // POST, PUT, DELETE for guest
    if (url.includes("/forecast/simulations/run")) {
      let payload: Record<string, unknown> = {};
      try {
        payload = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        payload = {};
      }
      const horizonMonths = Number(payload.horizonMonths) || 12;
      const perturbations = Array.isArray(payload.perturbations)
        ? (payload.perturbations as Array<{
            type?: string;
            amount?: string;
            startMonth?: number;
            durationMonths?: number;
            targetMonth?: number;
          }>)
        : [];
      const startingBalance = 163700000;
      const baseNetFlow = 22500000;
      let baseBalance = startingBalance;
      let simBalance = startingBalance;
      let minSimBalance = startingBalance;
      let minSimMonth = 1;
      const monthlyComparison: Array<{
        monthIndex: number;
        monthDate: string;
        baselineBalance: string;
        simulatedBalance: string;
        monthlyDelta: string;
        baselineNetFlow: string;
        simulatedNetFlow: string;
      }> = [];
      for (let m = 1; m <= horizonMonths; m++) {
        const dt = new Date(Number(currentYear), Number(currentMonth) - 1 + m, 1);
        const monthDate = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
        baseBalance += baseNetFlow;
        let delta = 0;
        for (const p of perturbations) {
          const amt = Number(p.amount) || 0;
          if (p.type === "RECURRING_EXPENSE") {
            const start = p.startMonth ?? 1;
            const dur = p.durationMonths ?? horizonMonths;
            if (m >= start && m < start + dur) delta -= amt;
          } else if (p.type === "RECURRING_INCOME") {
            const start = p.startMonth ?? 1;
            const dur = p.durationMonths ?? horizonMonths;
            if (m >= start && m < start + dur) delta += amt;
          } else if (p.type === "ONE_OFF_EXPENSE" && m === (p.targetMonth ?? 1)) {
            delta -= amt;
          } else if (p.type === "ONE_OFF_INCOME" && m === (p.targetMonth ?? 1)) {
            delta += amt;
          }
        }
        const simNetFlow = baseNetFlow + delta;
        simBalance += simNetFlow;
        if (simBalance < minSimBalance) {
          minSimBalance = simBalance;
          minSimMonth = m;
        }
        monthlyComparison.push({
          monthIndex: m,
          monthDate,
          baselineBalance: baseBalance.toFixed(2),
          simulatedBalance: simBalance.toFixed(2),
          monthlyDelta: (simBalance - baseBalance).toFixed(2),
          baselineNetFlow: baseNetFlow.toFixed(2),
          simulatedNetFlow: simNetFlow.toFixed(2),
        });
      }
      const netDelta = simBalance - baseBalance;
      const isDeficitProjected = minSimBalance < 0;
      responseData = {
        success: true,
        data: {
          currency: "VND",
          horizonMonths,
          startingBalance: startingBalance.toFixed(2),
          summary: {
            baselineEndBalance: baseBalance.toFixed(2),
            simulatedEndBalance: simBalance.toFixed(2),
            netDelta: netDelta.toFixed(2),
            minimumSimulatedBalance: minSimBalance.toFixed(2),
            minimumBalanceMonth: minSimMonth,
            isDeficitProjected,
            riskAssessment: isDeficitProjected
              ? "HIGH_DEFICIT_RISK"
              : netDelta < -0.15 * startingBalance
                ? "MODERATE_IMPACT"
                : "LOW_IMPACT",
          },
          monthlyComparison,
          goalImpacts: [],
        },
      };
    } else if (url.includes("/ai-assistant/insights")) {
      responseData = { success: true, data: GUEST_AI_INSIGHTS };
    } else if (url.includes("/ai-assistant/recommendations")) {
      responseData = { success: true, data: GUEST_AI_RECOMMENDATIONS };
    } else if (url.includes("/ai-assistant/chat")) {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const q = String(body.question || "").toLowerCase();
      let answer = GUEST_AI_CHAT.answer;
      let highlights = GUEST_AI_CHAT.highlights;
      if (q.includes("ngân sách") || q.includes("budget")) {
        answer = "Trong tháng này, bạn có 2 ngân sách: 'Ăn uống' (đã tiêu 54%) và 'Mua sắm' (đã tiêu 88% - gần chạm hạn mức). Bạn nên cân nhắc hạn chế mua sắm không thiết yếu trong 2 tuần tới.";
        highlights = ["Ngân sách Ăn uống: Còn lại 2.750.000đ", "Ngân sách Mua sắm: Cảnh báo 88% hạn mức"];
      } else if (q.includes("tiết kiệm") || q.includes("mục tiêu") || q.includes("saving")) {
        answer = "Bạn đang có 2 mục tiêu tiết kiệm tích cực: 'Du lịch Đà Lạt' (đã đạt 63.3%) và 'Quỹ dự phòng khẩn cấp' (đã đạt 70%). Cả hai đều đang tiến triển rất tốt!";
        highlights = ["Quỹ Đà Lạt: 9.500.000 / 15.000.000đ", "Quỹ khẩn cấp: 35.000.000 / 50.000.000đ"];
      } else if (q.includes("nợ") || q.includes("cho vay") || q.includes("debt") || q.includes("loan")) {
        answer = "Hiện tại bạn có 1 khoản cho vay (cho Tuấn Anh vay 20 triệu, đã thu hồi 10 triệu) và 1 khoản nợ trả góp (MacBook 30 triệu, đã trả 15 triệu). Các kỳ hạn đều được thanh toán đúng hạn.";
        highlights = ["Cho vay: Còn phải thu 10.000.000đ", "Nợ trả góp: Còn phải trả 15.000.000đ"];
      }
      responseData = {
        success: true,
        data: {
          answer,
          highlights,
          caveats: [
            "Bạn đang trải nghiệm dữ liệu mẫu trong Chế độ Dùng thử (100% xử lý tại máy, không tiêu tốn token AI thật).",
          ],
          suggestedActions: GUEST_AI_CHAT.suggestedActions,
        },
      };
    } else if (url.includes("/ai-assistant/categorize")) {
      responseData = {
        success: true,
        data: {
          category: GUEST_CATEGORIES[1],
          confidence: 0.95,
          reasoning: "Phân loại dựa trên dữ liệu mẫu",
        },
      };
    } else if (url.includes("/ai-assistant/receipt")) {
      let filename = "";
      if (typeof FormData !== "undefined" && config.data instanceof FormData) {
        const entry = config.data.get("receipt");
        if (entry instanceof File) {
          filename = entry.name.toLowerCase();
        }
      }

      if (filename.includes("techcombank")) {
        responseData = {
          success: true,
          data: {
            documentType: "BANK_TRANSFER",
            transactionType: "EXPENSE",
            bankName: "Techcombank",
            referenceCode: "FT27010188912",
            merchant: "Techcombank — NGUYEN MINH TUAN",
            merchantName: "Techcombank — NGUYEN MINH TUAN",
            totalAmount: "1850000",
            currency: "VND",
            taxAmount: null,
            transactionDate: todayStr,
            category: {
              id: "cat-sub-9",
              name: "Điện nước",
              type: "EXPENSE",
              icon: "bolt",
              color: "#BE185D",
            },
            lineItems: [],
            rawText: `TECHCOMBANK • MOBILE BANKING\nChuyển tiền thành công\nSố tiền: 1.850.000 VND\nNgười nhận: NGUYEN MINH TUAN\nNgân hàng: Vietcombank (VCB)\nMã GD: FT27010188912\nNgày: ${todayStr} 09:42\nNội dung: Thanh toan tien dien nuoc`,
            confidence: 0.97,
            warnings: [
              "Vui lòng đối chiếu các giá trị đã trích xuất với hóa đơn gốc trước khi tạo giao dịch.",
              "Hóa đơn mẫu mô phỏng trong Chế độ Dùng thử (100% xử lý tại máy, không tốn token AI thật).",
            ],
          },
        };
      } else if (filename.includes("highlands")) {
        responseData = {
          success: true,
          data: {
            documentType: "RECEIPT",
            transactionType: "EXPENSE",
            bankName: null,
            referenceCode: null,
            merchant: "Highlands Coffee",
            merchantName: "Highlands Coffee",
            totalAmount: "85000",
            currency: "VND",
            taxAmount: null,
            transactionDate: todayStr,
            category: {
              id: "cat-sub-3",
              name: "Cà phê & Đồ uống",
              type: "EXPENSE",
              icon: "coffee",
              color: "#D97706",
            },
            lineItems: [
              { name: "Phin Sữa Đá (Size L)", quantity: 1, unitPrice: "45000", totalAmount: "45000" },
              { name: "Trà Sen Vàng (Size M)", quantity: 1, unitPrice: "40000", totalAmount: "40000" },
            ],
            rawText: `HIGHLANDS COFFEE\nCN Nguyễn Huệ, Q.1, TP.HCM\nNgày: ${todayStr}\nOrder #HL-304\n1. Phin Sữa Đá (L): 45.000đ\n2. Trà Sen Vàng (M): 40.000đ\nTổng thanh toán: 85.000 VND`,
            confidence: 0.98,
            warnings: [
              "Vui lòng đối chiếu các giá trị đã trích xuất với hóa đơn gốc trước khi tạo giao dịch.",
              "Hóa đơn mẫu mô phỏng trong Chế độ Dùng thử (100% xử lý tại máy, không tốn token AI thật).",
            ],
          },
        };
      } else {
        responseData = {
          success: true,
          data: {
            documentType: "RECEIPT",
            transactionType: "EXPENSE",
            bankName: null,
            referenceCode: null,
            merchant: "Siêu thị Co.opmart",
            merchantName: "Siêu thị Co.opmart",
            totalAmount: "250000",
            currency: "VND",
            taxAmount: "20000",
            transactionDate: todayStr,
            category: {
              id: "cat-sub-5",
              name: "Đi siêu thị",
              type: "EXPENSE",
              icon: "cart",
              color: "#B45309",
            },
            lineItems: [
              { name: "Sữa chua hoa quả Co.op", quantity: 2, unitPrice: "35000", totalAmount: "70000" },
              { name: "Bánh mì sandwich bơ", quantity: 1, unitPrice: "45000", totalAmount: "45000" },
              { name: "Nước ép cam ép tươi 1L", quantity: 2, unitPrice: "55000", totalAmount: "110000" },
              { name: "Khăn giấy ướt cao cấp", quantity: 1, unitPrice: "25000", totalAmount: "25000" },
            ],
            rawText: `SIEU THI CO.OPMART\nNgay: ${todayStr}\n1. Sua chua hoa qua: 70.000\n2. Banh mi sandwich: 45.000\n3. Nuoc ep cam: 110.000\n4. Khan giay: 25.000\nTong tien: 250.000 VND\nVAT 8%: 20.000 VND`,
            confidence: 0.96,
            warnings: [
              "Vui lòng đối chiếu các giá trị đã trích xuất với hóa đơn gốc trước khi tạo giao dịch.",
              "Hóa đơn mẫu mô phỏng trong Chế độ Dùng thử (100% xử lý tại máy, không tốn token AI thật).",
            ],
          },
        };
      }
    } else if (url.match(/\/transactions\/[^/?]+\/receipt$/) && method === "put") {
      const txId = url.split("/transactions/")[1]?.split("/receipt")[0];
      const targetTx = GUEST_TRANSACTIONS.find((t) => t.id === txId);
      if (targetTx) {
        (targetTx as { receiptUrl: string | null }).receiptUrl = "/mock-receipt.png";
        targetTx.updatedAt = new Date().toISOString();
      }
      responseData = {
        success: true,
        data: targetTx || GUEST_TRANSACTIONS[0],
        message: "Đã đính kèm ảnh hóa đơn trong chế độ dùng thử",
      };
    } else if (url.includes("/transactions") && method === "post") {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const wallet = GUEST_WALLETS.find((w) => w.id === body.walletId) || GUEST_WALLETS[0];
      const flatCategories = GUEST_CATEGORIES.flatMap((parent) => [
        { id: parent.id, name: parent.name, type: parent.type, color: parent.color, icon: parent.icon },
        ...(parent.children || []).map((child) => ({
          id: child.id,
          name: child.name,
          type: child.type,
          color: child.color,
          icon: child.icon,
        })),
      ]);
      const txType: "INCOME" | "EXPENSE" = body.type === "INCOME" ? "INCOME" : "EXPENSE";
      const category =
        flatCategories.find((c) => c.id === body.categoryId) ||
        flatCategories.find((c) => c.type === txType) ||
        flatCategories[0];
      const amountNum = Math.max(0, Number(body.amount) || 0);
      const currentBal = Number(wallet.balance) || 0;
      const nextBal = txType === "INCOME" ? currentBal + amountNum : currentBal - amountNum;
      wallet.balance = String(Math.round(nextBal));
      wallet.updatedAt = new Date().toISOString();

      const txDate = typeof body.date === "string" && body.date ? body.date : todayStr;
      const desc = typeof body.description === "string" && body.description.trim()
        ? body.description.trim()
        : category.name;
      const created = {
        id: `tx-guest-${Date.now()}`,
        walletId: wallet.id,
        categoryId: category.id,
        amount: String(amountNum),
        type: txType,
        category,
        wallet: { id: wallet.id, name: wallet.name, currency: wallet.currency },
        date: txDate,
        transactionDate: txDate,
        note: desc,
        description: desc,
        receiptUrl: null,
        location: typeof body.location === "string" ? body.location : null,
        isRecurring: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      GUEST_TRANSACTIONS.unshift(created as any);
      responseData = {
        success: true,
        data: created,
        message: "Đã lưu giao dịch trong chế độ dùng thử",
      };
    } else if (url.includes("/debts/preview")) {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const principal = Number(body.principal) || 20000000;
      const term = Number(body.termMonths) || 6;
      const rate = Number(body.annualInterestRate) || 5;
      const method = (body.method as string) || "FIXED_ANNUITY";
      const totalInterest = Math.round((principal * (rate / 100) * term) / 12);
      const monthlyPrincipal = Math.round(principal / term);

      responseData = {
        success: true,
        data: {
          method,
          summary: {
            principal,
            totalInterest,
            totalPayment: principal + totalInterest,
            termMonths: term,
          },
          installments: Array.from({ length: term }, (_, i) => ({
            period: i + 1,
            dueDate: `${currentYear}-${String(Math.min(12, ((now.getMonth() + i) % 12) + 1)).padStart(2, "0")}-15`,
            principalDue: monthlyPrincipal,
            interestDue: Math.round(totalInterest / term),
            totalDue: monthlyPrincipal + Math.round(totalInterest / term),
            remainingPrincipal: Math.max(0, principal - (i + 1) * monthlyPrincipal),
          })),
        },
      };
    } else if (url.includes("/savings/preview")) {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const principal = Number(body.principalAmount) || 50000000;
      const rate = Number(body.interestRate) || 4.8;
      const term = Number(body.termMonths) || 6;
      const startDateStr = (body.startDate as string) || todayStr;
      const sDate = new Date(startDateStr);
      const mDate = new Date(sDate);
      mDate.setMonth(mDate.getMonth() + term);
      const actualDays = Math.max(1, Math.round((mDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)));
      const estInterest = Math.round((principal * (rate / 100) * actualDays) / 365);
      const maturityDateStr = mDate.toISOString().slice(0, 10);
      responseData = {
        success: true,
        data: {
          principalAmount: String(principal),
          interestRate: String(rate),
          termMonths: term,
          startDate: startDateStr,
          maturityDate: maturityDateStr,
          actualDays,
          estimatedInterest: String(estInterest),
          totalAtMaturity: String(principal + estInterest),
        },
      };
    } else if (url.includes("/invitations/accept")) {
      responseData = {
        success: true,
        data: GUEST_MEMBERS[1],
        message: "Đã tham gia ví dùng chung thành công trong chế độ dùng thử",
      };
    } else if (url.includes("/invitations")) {
      responseData = {
        success: true,
        data: {
          id: "inv-mock-" + Date.now(),
          walletId: "wallet-guest-shared",
          inviterId: GUEST_USER.id,
          role: "MEMBER",
          inviteCode: "FW-GUEST7",
          qrCodeDataUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='white'/><rect x='10' y='10' width='30' height='30' fill='black'/><rect x='60' y='10' width='30' height='30' fill='black'/><rect x='10' y='60' width='30' height='30' fill='black'/></svg>",
          status: "PENDING",
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          createdAt: new Date().toISOString(),
        },
      };
    } else if (url.includes("/members/leave") || url.includes("/leave")) {
      responseData = {
        success: true,
        data: { id: "wallet-guest-shared" },
        message: "Đã rời ví dùng chung trong chế độ dùng thử",
      };
    } else if (url.includes("/members")) {
      responseData = {
        success: true,
        data: GUEST_MEMBERS[1],
        message: "Đã cập nhật thành viên trong chế độ dùng thử",
      };
    } else if (url.includes("/query/parse")) {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const rawQuery = String(body.query || "Chi tiêu tháng này theo danh mục");
      const qLower = rawQuery.toLowerCase();
      const txType = qLower.includes("thu") || qLower.includes("lương") ? "INCOME" : "EXPENSE";
      responseData = {
        success: true,
        data: {
          ast: {
            rawQuery,
            timeRange: { type: qLower.includes("tuần") ? "THIS_WEEK" : "THIS_MONTH" },
            transactionType: txType,
            aggregation: qLower.includes("trung bình") ? "AVERAGE" : "SUM",
            groupBy: "CATEGORY",
          },
          interpretedDescription: `Tính tổng ${txType === "INCOME" ? "thu nhập" : "chi tiêu"} ${qLower.includes("tuần") ? "tuần này" : "tháng này"} nhóm theo danh mục.`,
        },
      };
    } else if (url.includes("/query/execute")) {
      let body: Record<string, unknown> = {};
      try {
        body = typeof config.data === "string" ? JSON.parse(config.data || "{}") : (config.data || {});
      } catch {
        body = {};
      }
      const rawQuery = String(body.query || (body.ast as { rawQuery?: string } | undefined)?.rawQuery || "");
      const qLower = rawQuery.toLowerCase();
      const matched = GUEST_TRANSACTIONS.filter((tx) => {
        if (qLower.includes("ăn") || qLower.includes("cà phê")) {
          return tx.categoryId.startsWith("cat-sub-3") || tx.categoryId.startsWith("cat-sub-4") || tx.categoryId.startsWith("cat-sub-5");
        }
        if (qLower.includes("mua sắm")) {
          return tx.categoryId.startsWith("cat-sub-10") || tx.categoryId.startsWith("cat-sub-11");
        }
        if (qLower.includes("thu") || qLower.includes("lương")) {
          return tx.type === "INCOME";
        }
        return tx.type === "EXPENSE";
      });
      const total = matched.reduce((sum, tx) => sum + Number(tx.amount), 0);
      const count = matched.length;
      const avg = count > 0 ? Math.round(total / count) : 0;
      const amounts = matched.map((tx) => Number(tx.amount));
      const groupMap = new Map<string, { label: string; total: number; count: number }>();
      for (const tx of matched) {
        const prev = groupMap.get(tx.category.id) || { label: tx.category.name, total: 0, count: 0 };
        prev.total += Number(tx.amount);
        prev.count += 1;
        groupMap.set(tx.category.id, prev);
      }
      responseData = {
        success: true,
        data: {
          summary: `Tìm thấy ${count} giao dịch phù hợp (chế độ Dùng thử) với tổng giá trị ${total.toLocaleString("vi-VN")} VND.`,
          timeRangeDescription: qLower.includes("tuần") ? "Tuần này" : "Tháng này",
          aggregation: "SUM",
          totalValue: String(total),
          count,
          average: String(avg),
          minValue: amounts.length ? String(Math.min(...amounts)) : null,
          maxValue: amounts.length ? String(Math.max(...amounts)) : null,
          currency: "VND",
          groups: Array.from(groupMap.entries()).map(([key, val]) => ({
            key,
            label: val.label,
            total: String(val.total),
            count: val.count,
          })),
          items: matched.slice(0, 8).map((tx) => ({
            id: tx.id,
            date: tx.date,
            amount: tx.amount,
            type: tx.type,
            description: tx.description,
            categoryName: tx.category.name,
            walletName: tx.wallet.name,
          })),
        },
      };
    } else if (url.includes("/savings")) {
      responseData = {
        success: true,
        data: GUEST_SAVINGS[0],
        message: "Thao tác sổ tiết kiệm thành công trong chế độ dùng thử",
      };
    } else {
      responseData = {
        success: true,
        data: { id: "mock-id-" + Date.now() },
        message: "Dữ liệu được cập nhật trong chế độ dùng thử",
      };
    }
  }

  return {
    data: responseData,
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  };
}
