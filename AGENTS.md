# FinWise Frontend Agent Guide

Tài liệu này là điểm vào chính cho mọi phiên làm việc với Codex/Agent trong frontend repository (`finwise-miniapp-fe`).
Mục tiêu là giữ cách phân tích, thiết kế giao diện Claymorphism, và triển khai tính năng nhất quán.

## Context bắt buộc

Trước khi sửa code:

1. Đọc `.agents/project.md`.
2. Đọc các quy tắc trong `.agents/rules/` có liên quan; với thay đổi code frontend, tối thiểu đọc cả ba file:
   - `.agents/rules/architecture.md`
   - `.agents/rules/tech-defaults.md`
   - `.agents/rules/workflow.md`
3. Đọc `.agents/memory.md` để biết trạng thái và quyết định dài hạn hiện tại.
4. Nếu có `.agents/local.md`, đọc file đó sau cùng. Đây là ghi chú riêng của máy và không được commit.

Code và cấu hình đang chạy là nguồn sự thật cao nhất. Nếu tài liệu khác với code, hãy nêu sự khác biệt, làm theo yêu cầu hiện tại và cập nhật tài liệu khi thay đổi đã được xác nhận.

## Nguyên tắc cốt lõi

- **Nhất quán Design System**: TUYỆT ĐỐI tuân thủ phong cách Claymorphism đã cấu hình trong `tailwind.config.js` và các base components trong `src/components/ui/`. Không tự sáng chế các màu sắc, shadow hay border-radius mới.
- **Tách biệt Logic**: Tách rõ components hiển thị (UI) và logic gọi API (services, react-query hooks) hoặc quản lý state (Zustand).
- **Phản hồi trạng thái (Feedback states)**: Luôn xử lý các trạng thái loading, error, empty cho mọi màn hình tương tác dữ liệu từ API. Sử dụng hiệu ứng skeleton bo tròn theo phong cách đất sét.
- **TypeScript Strict**: Định nghĩa kiểu rõ ràng cho tất cả request, response và component props. Tránh sử dụng kiểu `any`.
- **An toàn bảo mật**: Không lưu các API key hay thông tin nhạy cảm vào code nguồn. Dùng biến môi trường thông qua `.env`.

## Hoàn tất công việc

- Kiểm tra diff để không ghi đè thay đổi có sẵn của người dùng.
- Chạy kiểm tra phù hợp theo `.agents/rules/workflow.md`.
- Nêu ngắn gọn: file đã đổi, kiểm tra đã chạy, và hướng dẫn verify thủ công nếu cần.
- Khi một quyết định giao diện hoặc trạng thái dự án bền vững thay đổi, cập nhật `.agents/memory.md`.
