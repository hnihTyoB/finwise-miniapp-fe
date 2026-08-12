import React, { useState } from "react";
import { Page, Header } from "zmp-ui";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { IconWrapper } from "@/components/ui/IconWrapper";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { Tabs } from "@/components/ui/Tabs";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  IconGradients,
  HomeIcon,
  WalletIcon,
  TransactionIcon,
  TransferIcon,
  BudgetIcon,
  SavingGoalIcon,
  ReportIcon,
  AIAssistantIcon,
  NotificationIcon,
  UserIcon,
  PlusIcon,
  FoodIcon,
} from "@/components/ui/icons";

const StyleGuidePage: React.FC = () => {
  // State for interactive tab component
  const [activeTab, setActiveTab] = useState("tab-1");
  const tabItems = [
    { key: "tab-1", label: "Tổng Quan" },
    { key: "tab-2", label: "Thu Nhập" },
    { key: "tab-3", label: "Chi Tiêu" },
  ];

  // State for Modal component
  const [isModalOpen, setIsModalOpen] = useState(false);

  // State for interactive progress bar values
  const [progressVal, setProgressVal] = useState(65);

  // Options for select component
  const selectOptions = [
    { value: "vnd", label: "Việt Nam Đồng (VND)" },
    { value: "usd", label: "Đô la Mỹ (USD)" },
    { value: "eur", label: "Đồng Euro (EUR)" },
  ];

  return (
    <Page className="page">
      <Header title="Style Guide & Design System" showBackIcon={false} />
      
      {/* Load SVG Gradients for Claymorphism Icons */}
      <IconGradients />

      <div className="flex flex-col gap-8 mt-4 pb-20">
        
        {/* Intro */}
        <div className="text-center px-4">
          <h1 className="clay-title-h1 text-clay-primary">Claymorphism Theme System</h1>
          <p className="clay-caption mt-1">
            Design tokens thích ứng Light/Dark cho giao diện đất sét mềm mại của FinWise
          </p>
        </div>

        {/* Section: Bảng màu & Typography */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">1. Typography & Colors</h2>
          
          {/* Typography */}
          <div className="flex flex-col gap-3 mb-6">
            <h3 className="clay-title-h3 text-clay-text/60 mb-1">Typography Scale</h3>
            <div>
              <span className="text-xs text-clay-text-muted">clay-title-h1 (32px / Baloo 2):</span>
              <h1 className="clay-title-h1">Chào mừng bạn! 5.000.000đ</h1>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">clay-title-h2 (24px / Baloo 2):</span>
              <h2 className="clay-title-h2">Ví của tôi</h2>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">clay-title-h3 (18px / Baloo 2):</span>
              <h3 className="clay-title-h3">Danh mục ăn uống</h3>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">clay-body (16px / Nunito):</span>
              <p className="clay-body">Đây là nội dung hiển thị bình thường, dễ đọc và tròn trịa.</p>
            </div>
            <div>
              <span className="text-xs text-clay-text-muted">clay-caption (13px / Nunito):</span>
              <p className="clay-caption">Giao dịch thực hiện lúc 12:30 hôm nay</p>
            </div>
          </div>

          {/* Color Palette */}
          <div>
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">Màu sắc Semantic</h3>
            <p className="clay-caption mb-3">Dùng nút chuyển ở góc trên bên phải để kiểm tra cùng một semantic token trong cả hai giao diện.</p>
            <div className="grid grid-cols-2 gap-3 text-xs font-semibold">
              <div className="bg-clay-bg text-clay-text p-3 rounded-clay-sm border border-clay-border">Nền ứng dụng</div>
              <div className="bg-clay-surface text-clay-text p-3 rounded-clay-sm border border-clay-highlight/60 shadow-clay-pressed">Card / Input</div>
              <div className="bg-clay-primary text-clay-on-primary p-3 rounded-clay-sm">Primary</div>
              <div className="bg-clay-primary-dark text-clay-on-primary p-3 rounded-clay-sm">Primary strong</div>
              <div className="bg-clay-income text-clay-on-status p-3 rounded-clay-sm">Income / Success</div>
              <div className="bg-clay-expense text-clay-on-status p-3 rounded-clay-sm">Expense / Error</div>
              <div className="bg-clay-warning text-clay-on-status p-3 rounded-clay-sm">Warning</div>
              <div className="bg-clay-info text-clay-on-status p-3 rounded-clay-sm">Info</div>
            </div>
          </div>
        </Card>

        {/* Section: Buttons */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">2. Buttons (Nút bấm)</h2>
          <p className="clay-caption mb-4">Ấn thử nút để trải nghiệm hiệu ứng lún (shadow-clay-pressed) & tịnh tiến tịt xuống chân thực!</p>
          
          <div className="flex flex-col gap-4">
            {/* Primary Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">Primary:</span>
              <Button variant="primary">Nút Chính</Button>
              <Button variant="primary" shape="pill">Nút Pill</Button>
              <Button variant="primary" disabled>Disabled</Button>
            </div>

            {/* Secondary Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">Secondary:</span>
              <Button variant="secondary">Nút Phụ</Button>
              <Button variant="secondary" shape="pill">Pill Shape</Button>
              <Button variant="secondary" disabled>Disabled</Button>
            </div>

            {/* Ghost Variant */}
            <div className="flex flex-wrap gap-3 items-center">
              <span className="w-24 text-xs font-semibold text-clay-text-muted">Ghost:</span>
              <Button variant="ghost">Bỏ qua</Button>
              <Button variant="ghost" disabled>Disabled</Button>
            </div>

            {/* Full Width Button */}
            <div className="mt-2">
              <Button variant="primary" fullWidth>Nút Rộng Toàn Bộ Màn Hình</Button>
            </div>
          </div>
        </Card>

        {/* Section: Cards */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">3. Cards (Thẻ)</h2>
          <div className="flex flex-col gap-4">
            <Card className="bg-clay-surface p-4 border border-clay-highlight/50">
              <h4 className="font-baloo font-bold text-clay-text">Raised Card (Mặc định)</h4>
              <p className="text-sm text-clay-text-muted">Thẻ nổi trên bề mặt nền mịn màng.</p>
            </Card>

            <Card hoverable className="p-4">
              <h4 className="font-baloo font-bold text-clay-primary">Hoverable / Clickable Card</h4>
              <p className="text-sm text-clay-text-muted">Khi hover hoặc chạm, thẻ sẽ nổi cao hơn nữa.</p>
            </Card>
          </div>
        </Card>

        {/* Section: Inputs & Selects */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">4. Inputs & Selects</h2>
          <p className="clay-caption mb-4">Các ô nhập liệu dạng "hốc" lõm vào trong đất sét (shadow-clay-pressed inset).</p>
          
          <div className="flex flex-col gap-4">
            {/* TextInput */}
            <Input
              label="Số tiền giao dịch (VND)"
              placeholder="Nhập số tiền..."
              type="number"
            />
            
            {/* TextInput with error */}
            <Input
              label="Ghi chú chi tiêu"
              placeholder="Ví dụ: Ăn trưa văn phòng..."
              error="Nội dung ghi chú không được để trống"
              defaultValue=""
            />

            {/* Select Dropdown */}
            <Select
              label="Chọn đơn vị tiền tệ"
              options={selectOptions}
              defaultValue="vnd"
            />

            {/* Disabled Input */}
            <Input
              label="Tài khoản liên kết (Khóa)"
              value="ZaloPay - 0987******"
              disabled
            />
          </div>
        </Card>

        {/* Section: Badges & Icon Wrappers */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">5. Badges & Icon Wrappers</h2>
          
          {/* Badges */}
          <div className="mb-6">
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">Badges (Pastel & Nút trạng thái)</h3>
            <div className="flex flex-wrap gap-2">
              <Badge type="primary">Hệ thống</Badge>
              <Badge type="income">Thu nhập (+)</Badge>
              <Badge type="expense">Chi tiêu (-)</Badge>
              <Badge type="warning">Vượt hạn mức</Badge>
              <Badge type="info">Tin tức</Badge>
            </div>
          </div>

          {/* Icon Wrappers */}
          <div>
            <h3 className="clay-title-h3 text-clay-text/60 mb-3">Icon Wrappers (Bọc icon danh mục)</h3>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <IconWrapper type="income" size="sm">
                  <SavingGoalIcon size={18} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">Small (40px) - Income</span>
              </div>
              <div className="flex items-center gap-4">
                <IconWrapper type="expense" size="md">
                  <FoodIcon size={24} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">Medium (48px) - Expense</span>
              </div>
              <div className="flex items-center gap-4">
                <IconWrapper type="primary" size="lg">
                  <AIAssistantIcon size={32} />
                </IconWrapper>
                <span className="text-sm font-semibold text-clay-text">Large (64px) - Primary</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Section: Avatar */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">6. Avatar</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-end gap-2">
              <Avatar size="sm" />
              <Avatar size="md" />
              <Avatar size="lg" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-clay-text">Avatar bo tròn</span>
              <span className="clay-caption">Viền trắng dày 3px & Shadow nhẹ</span>
            </div>
          </div>
        </Card>

        {/* Section: Tabs */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">7. Tabs (Chuyển tab)</h2>
          <p className="clay-caption mb-3">Tabs được tích hợp rãnh trượt âm xuống đất sét, tab được chọn sẽ nổi hẳn lên.</p>
          <Tabs
            tabs={tabItems}
            activeTab={activeTab}
            onChange={(key) => setActiveTab(key)}
          />
          <div className="mt-3 p-3 bg-clay-bg rounded-clay-sm text-center text-sm text-clay-text shadow-clay-pressed">
            Đang hiển thị nội dung của: <span className="font-bold text-clay-primary">{tabItems.find(t => t.key === activeTab)?.label}</span>
          </div>
        </Card>

        {/* Section: Progress Bar */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">8. Progress Bar</h2>
          <p className="clay-caption mb-4">Dùng cho quản lý ngân sách & mục tiêu tiết kiệm. Điều chỉnh thanh trượt dưới để xem cập nhật trực quan.</p>
          
          <div className="flex flex-col gap-4">
            {/* Interactive Control */}
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xs font-semibold text-clay-text">Chỉnh tiến độ:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={progressVal}
                onChange={(e) => setProgressVal(Number(e.target.value))}
                className="w-full accent-clay-primary"
              />
              <span className="text-sm font-bold text-clay-primary w-10 text-right">{progressVal}%</span>
            </div>

            {/* Variations */}
            <div className="flex flex-col gap-3">
              <div>
                <span className="text-xs text-clay-text-muted">Primary (Ngân sách mặc định):</span>
                <ProgressBar value={progressVal} type="primary" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">Income (Tiết kiệm):</span>
                <ProgressBar value={progressVal} type="income" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">Expense (Đã chi):</span>
                <ProgressBar value={progressVal} type="expense" />
              </div>
              <div>
                <span className="text-xs text-clay-text-muted">Warning (Cận hạn mức):</span>
                <ProgressBar value={progressVal} type="warning" />
              </div>
            </div>
          </div>
        </Card>

        {/* Section: Modal & Sheet */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">9. Modal & Sheet</h2>
          <div className="text-center py-2">
            <Button variant="primary" onClick={() => setIsModalOpen(true)}>
              Mở Modal Thử Nghiệm
            </Button>
          </div>

          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Thêm Mới Giao Dịch"
            footer={
              <>
                <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Hủy</Button>
                <Button variant="primary" onClick={() => setIsModalOpen(false)}>Lưu Giao Dịch</Button>
              </>
            }
          >
            <div className="flex flex-col gap-4">
              <p className="text-sm text-clay-text-muted">
                Modal thiết kế mềm mại, mờ đục hậu cảnh (backdrop blur), bo góc 32px rộng rãi và bóng đổ nổi bật.
              </p>
              <Input label="Tên giao dịch" placeholder="Nhập tên..." />
              <Input label="Số tiền" type="number" placeholder="0" />
            </div>
          </Modal>
        </Card>

        {/* Section: 3D Icons List */}
        <Card>
          <h2 className="clay-title-h2 mb-4 border-b pb-2 text-clay-primary-dark">10. 3D SVG Icons (Bảng Icon)</h2>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <HomeIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Home</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <WalletIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Ví</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <TransactionIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Giao dịch</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <TransferIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Chuyển ví</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <BudgetIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Ngân sách</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <SavingGoalIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Tiết kiệm</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <ReportIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Báo cáo</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <AIAssistantIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Trợ lý AI</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <NotificationIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Thông báo</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <UserIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Tài khoản</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <PlusIcon size={28} className="text-clay-primary" />
              <span className="text-[10px] text-clay-text-muted font-semibold">Thêm mới</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 p-2 bg-clay-bg rounded-clay-sm border border-clay-text/5">
              <FoodIcon size={28} />
              <span className="text-[10px] text-clay-text-muted font-semibold">Ăn uống</span>
            </div>
          </div>
        </Card>

      </div>
    </Page>
  );
};

export default StyleGuidePage;
