import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/mock-api';

test.describe('Transactions & Transfers balance updates', () => {
  test('creates an expense transaction and transfers funds, updating wallet balances', async ({
    page,
  }) => {
    const api = await setupMockApi(page, { role: 'USER' });
    await api.seedSession(page);

    // 1. Create an EXPENSE transaction of 500,000 VND on Ví Tiền Mặt (5,000,000 -> 4,500,000)
    await page.goto('/transactions');
    await page.getByRole('button', { name: /tạo giao dịch/i }).first().click();

    const txDialog = page.getByRole('dialog', { name: 'Tạo giao dịch' });
    await expect(txDialog).toBeVisible();

    await txDialog.getByLabel('Số tiền').fill('500000');
    await txDialog.getByLabel('Ví sử dụng').selectOption('wallet-cash');
    await txDialog.getByLabel('Danh mục').selectOption('cat-food');
    await txDialog.getByLabel('Ghi chú').fill('Ăn trưa E2E');
    await txDialog.getByRole('button', { name: 'Tạo giao dịch' }).click();

    await expect(txDialog).toBeHidden();
    await expect(page.getByText('Ăn trưa E2E')).toBeVisible();

    // Verify backend mock state and Wallets UI reflect 4,500,000 VND
    await page.goto('/wallets');
    await expect(page.getByText('Ví Tiền Mặt')).toBeVisible();
    await expect(page.getByText(/4[.,]500[.,]000/).first()).toBeVisible();

    // 2. Transfer 1,000,000 VND from Techcombank (20M -> 19M) to Ví Tiền Mặt (4.5M -> 5.5M)
    await page.goto('/transfers');
    await page.getByRole('main').getByRole('button', { name: 'Chuyển tiền', exact: true }).click();

    const transferDialog = page.getByRole('dialog', { name: 'Tạo lệnh chuyển tiền' });
    await expect(transferDialog).toBeVisible();

    // Swap default wallets (Ví Tiền Mặt -> Techcombank) so Techcombank is source and Ví Tiền Mặt is destination
    const sourceSelect = transferDialog.getByLabel('Ví nguồn', { exact: true });
    const destinationSelect = transferDialog.getByLabel('Ví đích', { exact: true });
    await expect(sourceSelect).toHaveValue('wallet-cash');
    await expect(destinationSelect).toHaveValue('wallet-bank');
    await transferDialog.getByRole('button', { name: 'Đổi vị trí ví nguồn và ví đích' }).click();
    await expect(sourceSelect).toHaveValue('wallet-bank');
    await expect(destinationSelect).toHaveValue('wallet-cash');
    await transferDialog.getByLabel('Số tiền').fill('1000000');
    await transferDialog.getByLabel('Ghi chú').fill('Rút tiền E2E');
    await transferDialog.getByRole('button', { name: 'Kiểm tra thông tin' }).click();

    // Confirm step in CreateTransferConfirmationModal
    const confirmBtn = page.getByRole('button', { name: 'Xác nhận chuyển' });
    await expect(confirmBtn).toBeVisible();
    await confirmBtn.click();

    await expect(confirmBtn).toBeHidden();
    await expect(page.getByRole('main').getByText('Rút tiền E2E')).toBeVisible();

    // Verify updated wallet balances
    await page.goto('/wallets');
    await expect(page.getByText(/19[.,]000[.,]000/).first()).toBeVisible();
    await expect(page.getByText(/5[.,]500[.,]000/).first()).toBeVisible();

    // Verify Idempotency-Key header was sent on both money-moving mutations
    const recordedKeys = api.getIdempotencyKeys();
    const txKey = recordedKeys.find((entry) => entry.method === 'POST' && entry.path === '/transactions');
    const trKey = recordedKeys.find((entry) => entry.method === 'POST' && entry.path === '/transfers');
    expect(txKey?.key).toBeTruthy();
    expect(trKey?.key).toBeTruthy();
    expect(txKey?.key).not.toBe(trKey?.key);
  });
});
