export type SampleReceiptPresetKey = "coopmart" | "techcombank" | "highlands";

export interface SampleReceiptPreset {
  key: SampleReceiptPresetKey;
  labelKey: string;
  fallbackLabel: string;
  amountLabel: string;
  tag: "RECEIPT" | "BANK_TRANSFER";
  filename: string;
}

export const SAMPLE_RECEIPT_PRESETS: SampleReceiptPreset[] = [
  {
    key: "coopmart",
    labelKey: "ai.ocr.sampleCoopmart",
    fallbackLabel: "Siêu thị Co.opmart",
    amountLabel: "250.000đ",
    tag: "RECEIPT",
    filename: "sample-coopmart-receipt.png",
  },
  {
    key: "techcombank",
    labelKey: "ai.ocr.sampleTechcombank",
    fallbackLabel: "Bill CK Techcombank",
    amountLabel: "1.850.000đ",
    tag: "BANK_TRANSFER",
    filename: "sample-techcombank-transfer.png",
  },
  {
    key: "highlands",
    labelKey: "ai.ocr.sampleHighlands",
    fallbackLabel: "Cà phê Highlands",
    amountLabel: "85.000đ",
    tag: "RECEIPT",
    filename: "sample-highlands-coffee.png",
  },
];

// Minimal 1x1 PNG fallback when Canvas toBlob is unavailable
const FALLBACK_PNG_BYTES = new Uint8Array([
  137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0,
  0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254,
  2, 254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
]);

function formatTodayVn(): string {
  const now = new Date();
  const d = String(now.getDate()).padStart(2, "0");
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const y = now.getFullYear();
  return `${d}/${m}/${y}`;
}

function drawDashedLine(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number) {
  ctx.save();
  ctx.strokeStyle = "#CBD5E1";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

function drawCoopmart(ctx: CanvasRenderingContext2D, width: number, today: string) {
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, 720);

  ctx.fillStyle = "#0F766E";
  ctx.fillRect(0, 0, width, 16);

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SIÊU THỊ CO.OPMART", width / 2, 68);

  ctx.fillStyle = "#475569";
  ctx.font = "15px sans-serif";
  ctx.fillText("189C Cống Quỳnh, Q.1, TP.HCM", width / 2, 96);
  ctx.fillText(`Ngày: ${today}   •   Số HD: CM-88241`, width / 2, 122);

  drawDashedLine(ctx, 32, 146, width - 32);

  ctx.textAlign = "left";
  ctx.fillStyle = "#334155";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("SẢN PHẨM", 36, 180);
  ctx.textAlign = "right";
  ctx.fillText("THÀNH TIỀN", width - 36, 180);

  const items: Array<[string, string, string]> = [
    ["Sữa chua hoa quả Co.op", "2 × 35.000", "70.000"],
    ["Bánh mì sandwich bơ", "1 × 45.000", "45.000"],
    ["Nước ép cam tươi 1L", "2 × 55.000", "110.000"],
    ["Khăn giấy ướt cao cấp", "1 × 25.000", "25.000"],
  ];

  let y = 224;
  for (const [name, qty, price] of items) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#0F172A";
    ctx.font = "16px sans-serif";
    ctx.fillText(name, 36, y);
    ctx.fillStyle = "#64748B";
    ctx.font = "13px sans-serif";
    ctx.fillText(qty, 36, y + 20);
    ctx.textAlign = "right";
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(`${price} đ`, width - 36, y + 6);
    y += 58;
  }

  drawDashedLine(ctx, 32, y + 12, width - 32);
  y += 50;

  ctx.textAlign = "left";
  ctx.fillStyle = "#475569";
  ctx.font = "16px sans-serif";
  ctx.fillText("Tạm tính", 36, y);
  ctx.textAlign = "right";
  ctx.fillText("230.000 đ", width - 36, y);

  y += 32;
  ctx.textAlign = "left";
  ctx.fillText("Thuế VAT (8%)", 36, y);
  ctx.textAlign = "right";
  ctx.fillText("20.000 đ", width - 36, y);

  y += 48;
  ctx.fillStyle = "#F1F5F9";
  ctx.fillRect(28, y - 30, width - 56, 56);
  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "left";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("TỔNG CỘNG", 42, y + 4);
  ctx.fillStyle = "#DC2626";
  ctx.textAlign = "right";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("250.000 VND", width - 42, y + 5);

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748B";
  ctx.font = "14px sans-serif";
  ctx.fillText("Cảm ơn Quý khách đã mua sắm!", width / 2, 650);
  ctx.font = "12px sans-serif";
  ctx.fillText("Hóa đơn mẫu FinWise OCR Demo", width / 2, 676);
}

function drawTechcombank(ctx: CanvasRenderingContext2D, width: number, today: string) {
  const grad = ctx.createLinearGradient(0, 0, width, 240);
  grad.addColorStop(0, "#DC2626");
  grad.addColorStop(1, "#991B1B");
  ctx.fillStyle = "#F8FAFC";
  ctx.fillRect(0, 0, width, 720);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, 230);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("TECHCOMBANK • MOBILE BANKING", width / 2, 54);

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(width / 2, 102, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16A34A";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("✓", width / 2, 112);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("Chuyển tiền thành công", width / 2, 158);
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("1.850.000 VND", width / 2, 202);

  // Card container
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(28, 256, width - 56, 370);
  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 256, width - 56, 370);

  const rows: Array<[string, string]> = [
    ["Người nhận", "NGUYEN MINH TUAN"],
    ["Ngân hàng nhận", "Vietcombank (VCB)"],
    ["Số tài khoản", "0071 0012 88912"],
    ["Thời gian", `${today} 09:42`],
    ["Mã giao dịch", "FT27010188912"],
    ["Nội dung", "Thanh toan tien dien nuoc"],
  ];

  let y = 304;
  for (const [label, value] of rows) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = "14px sans-serif";
    ctx.fillText(label, 48, y);

    ctx.textAlign = "right";
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(value, width - 48, y);

    if (label !== "Nội dung") {
      ctx.strokeStyle = "#F1F5F9";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(48, y + 18);
      ctx.lineTo(width - 48, y + 18);
      ctx.stroke();
    }
    y += 56;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#64748B";
  ctx.font = "12px sans-serif";
  ctx.fillText("Biên lai chuyển khoản mẫu • FinWise OCR Demo", width / 2, 672);
}

function drawHighlands(ctx: CanvasRenderingContext2D, width: number, today: string) {
  ctx.fillStyle = "#FFFBEB";
  ctx.fillRect(0, 0, width, 720);

  ctx.fillStyle = "#7F1D1D";
  ctx.fillRect(0, 0, width, 18);

  ctx.textAlign = "center";
  ctx.fillStyle = "#7F1D1D";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("HIGHLANDS COFFEE", width / 2, 74);

  ctx.fillStyle = "#57534E";
  ctx.font = "15px sans-serif";
  ctx.fillText("CN Nguyễn Huệ, Q.1, TP.HCM", width / 2, 102);
  ctx.fillText(`Ngày: ${today}  •  Order #HL-304`, width / 2, 128);

  drawDashedLine(ctx, 36, 156, width - 36);

  const items: Array<[string, string, string]> = [
    ["Phin Sữa Đá (Size L)", "1 × 45.000", "45.000 đ"],
    ["Trà Sen Vàng (Size M)", "1 × 40.000", "40.000 đ"],
  ];

  let y = 210;
  for (const [name, qty, price] of items) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#1C1917";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(name, 40, y);
    ctx.fillStyle = "#78716C";
    ctx.font = "14px sans-serif";
    ctx.fillText(qty, 40, y + 24);
    ctx.textAlign = "right";
    ctx.fillStyle = "#1C1917";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(price, width - 40, y + 8);
    y += 82;
  }

  drawDashedLine(ctx, 36, y + 20, width - 36);

  y += 86;
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(32, y - 34, width - 64, 68);
  ctx.fillStyle = "#1C1917";
  ctx.textAlign = "left";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("TỔNG THANH TOÁN", 48, y + 8);
  ctx.fillStyle = "#B91C1C";
  ctx.textAlign = "right";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("85.000 đ", width - 48, y + 9);

  ctx.textAlign = "center";
  ctx.fillStyle = "#78716C";
  ctx.font = "14px sans-serif";
  ctx.fillText("Wi-Fi: Highlands_Free • Pass: highlands123", width / 2, 560);
  ctx.font = "12px sans-serif";
  ctx.fillText("Hóa đơn mẫu FinWise OCR Demo", width / 2, 668);
}

export async function generateSampleReceiptFile(preset: SampleReceiptPresetKey): Promise<File> {
  const meta = SAMPLE_RECEIPT_PRESETS.find((item) => item.key === preset) || SAMPLE_RECEIPT_PRESETS[0];

  if (typeof document === "undefined") {
    return new File([FALLBACK_PNG_BYTES], meta.filename, { type: "image/png" });
  }

  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 720;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return new File([FALLBACK_PNG_BYTES], meta.filename, { type: "image/png" });
  }

  const today = formatTodayVn();
  if (preset === "techcombank") {
    drawTechcombank(ctx, canvas.width, today);
  } else if (preset === "highlands") {
    drawHighlands(ctx, canvas.width, today);
  } else {
    drawCoopmart(ctx, canvas.width, today);
  }

  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((result) => resolve(result), "image/png");
    } catch {
      resolve(null);
    }
  });

  if (!blob) {
    return new File([FALLBACK_PNG_BYTES], meta.filename, { type: "image/png" });
  }

  return new File([blob], meta.filename, { type: "image/png" });
}
