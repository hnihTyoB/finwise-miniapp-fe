# Bản đồ dự án FinWise Frontend

## Mục đích

Ứng dụng quản lý tài chính cá nhân dành cho người dùng Zalo ("Sổ tay Chi tiêu & Báo cáo Tài chính"). Giúp theo dõi thu nhập/chi tiêu, quản lý ví, lập ngân sách, tiết kiệm và hỗ trợ bằng AI Assistant.

## Công nghệ

- **Framework**: ZMP CLI (Zalo Mini Program) - React 18 + Vite 5 + TypeScript
- **UI Kit**: `zmp-ui` cho các thành phần bắt buộc (Page, Sheet container, Navigation) + Claymorphism Base Components làm nền hiển thị chính.
- **Native SDK**: `zmp-sdk` để lấy thông tin Zalo user, đăng nhập, chụp ảnh hóa đơn OCR.
- **Styling**: Tailwind CSS v3 với cấu hình tokens Claymorphism.
- **Data Fetching / Cache**: TanStack Query (React Query) v5.
- **State Management**: Zustand cho state toàn cục (auth, ui settings).
- **Form Validation**: Zod + React Hook Form.

## Cấu trúc thư mục (Feature-based)

```text
src/
├── app.ts                  # Điểm vào chính của ứng dụng
├── components/
│   ├── ui/                 # Base components Claymorphism (Button, Card, Input, v.v.)
│   └── shared/             # Components nghiệp vụ dùng chung (TransactionItem, WalletCard)
├── pages/                  # Thư mục chứa các trang nghiệp vụ
│   ├── home/               # Trang chủ
│   ├── wallet/             # Quản lý ví
│   ├── transaction/        # Giao dịch
│   ├── budget/             # Ngân sách
│   ├── saving-goal/        # Mục tiêu tiết kiệm
│   ├── report/             # Báo cáo tài chính
│   ├── ai-assistant/       # Trợ lý AI tài chính
│   └── style-guide/        # Trang thử nghiệm & tài liệu Design System
├── css/
│   ├── tailwind.scss       # Import directives của Tailwind
│   └── app.scss            # CSS tùy chỉnh và các lớp phong cách bổ sung
├── hooks/                  # Custom hooks dùng chung
├── services/               # Module gọi API (auth.service.ts, wallet.service.ts)
├── lib/
│   ├── api-client.ts       # Axios instance có đính kèm Bearer Token & Interceptor tự refresh
│   └── query-client.ts     # Cấu hình TanStack Query Client
├── stores/                 # Zustand stores (ví dụ: auth-store.ts)
├── types/                  # Kiểu dữ liệu TypeScript khớp với BE
└── utils/                  # Hàm tiện ích (định dạng tiền tệ, ngày tháng)
```

## Luồng API & Dữ liệu

```text
Component / Page
  -> React Hook Form / Zod (Validation phía Client)
  -> TanStack Query (Hooks sử dụng Services)
  -> services/ (Gọi API qua api-client)
  -> Backend API (/api/v1)
```

- **Base URL (Development)**: `http://localhost:7777/api/v1` (Port 7777 khớp với Backend `.env`).
- **Response Format**:
  ```json
  {
    "success": boolean,
    "message": string,
    "data": <dữ liệu trả về>,
    "errors": [] | null
  }
  ```
