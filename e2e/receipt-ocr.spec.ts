import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/mock-api';

test.describe('1-Tap Receipt & Banking Bill OCR', () => {
  test('extracts Techcombank transfer bill, edits inline, saves in 1 tap, and updates wallet balance', async ({
    page,
  }) => {
    const api = await setupMockApi(page, { role: 'USER' });
    await api.seedSession(page);

    await page.goto('/transactions');
    await page.getByRole('button', { name: /quét hóa đơn/i }).click();

    const ocrDialog = page.getByRole('dialog', { name: /trích xuất hóa đơn/i });
    await expect(ocrDialog).toBeVisible();

    // Tap the Techcombank transfer sample bill
    await ocrDialog.getByRole('button', { name: /techcombank/i }).click();

    // Verify bank transfer badges, metadata, and generated image preview
    await expect(ocrDialog.getByText('Chuyển khoản ngân hàng')).toBeVisible();
    await expect(ocrDialog.getByText('Techcombank', { exact: true })).toBeVisible();
    await expect(ocrDialog.getByText('FT27010188912', { exact: true })).toBeVisible();
    await expect(ocrDialog.locator('img[alt*="xem trước" i]').first()).toBeVisible();

    // Edit note inline and click 1-tap Save
    await ocrDialog.getByLabel('Ghi chú').fill('Thanh toán điện nước E2E');
    await ocrDialog.getByRole('button', { name: 'Lưu giao dịch ngay' }).click();

    // Verify saved success state and close
    await expect(ocrDialog.getByText('Đã lưu giao dịch thành công!')).toBeVisible();
    await expect(ocrDialog.getByText(/đã đính kèm ảnh hóa đơn/i)).toBeVisible();
    await ocrDialog.getByRole('button', { name: 'Đóng', exact: true }).click();
    await expect(ocrDialog).toBeHidden();

    // Verify new transaction is visible and Ví Tiền Mặt balance updated: 5,000,000 - 1,850,000 = 3,150,000
    await expect(page.getByRole('main').getByText('Thanh toán điện nước E2E')).toBeVisible();
    await page.goto('/wallets');
    await expect(page.getByText(/3[.,]150[.,]000/).first()).toBeVisible();
  });

  test('runs Co.opmart 1-tap sample bill fully locally in Guest Mode and persists transaction in session', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.locator('#btn-guest-explore').click();
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto('/transactions');
    await page.getByRole('button', { name: /quét hóa đơn/i }).click();

    const ocrDialog = page.getByRole('dialog', { name: /trích xuất hóa đơn/i });
    await expect(ocrDialog).toBeVisible();

    await ocrDialog.getByRole('button', { name: /co\.opmart/i }).click();

    // Verify 4 line items extracted
    await expect(ocrDialog.getByText(/chi tiết hóa đơn \(4\)/i)).toBeVisible();
    await expect(ocrDialog.getByText('Sữa chua hoa quả Co.op')).toBeVisible();

    await ocrDialog.getByRole('button', { name: 'Lưu giao dịch ngay' }).click();
    await expect(ocrDialog.getByText('Đã lưu giao dịch thành công!')).toBeVisible();
    await ocrDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

    // Newly saved Guest Mode transaction shows up in the list
    await expect(page.getByRole('main').getByText(/Siêu thị Co\.opmart/i).first()).toBeVisible();
  });
});
