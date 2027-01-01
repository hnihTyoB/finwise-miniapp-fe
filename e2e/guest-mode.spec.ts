import { expect, test } from '@playwright/test';

test.describe('Guest Mode Exploration', () => {
  test('enters sample mode from login and navigates to wallets and transactions without errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => {
      // zmp-ui / zmp-sdk reject plain objects outside Zalo WebView (reported as "Object")
      if (error.message !== 'Object') {
        pageErrors.push(error.message);
      }
    });

    await page.goto('/login');
    await page.locator('#btn-guest-explore').click();

    // Lands on Home dashboard in Guest Mode
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByText(/khách trải nghiệm|dữ liệu mẫu|dùng thử/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đã xảy ra lỗi' })).toBeHidden();

    // Navigate to Wallets and verify mock sample wallets render
    await page.goto('/wallets');
    await expect(page.getByText('Ví Tiền Mặt')).toBeVisible();
    await expect(page.getByText('Techcombank')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đã xảy ra lỗi' })).toBeHidden();

    // Navigate to Transactions and verify sample page renders cleanly
    await page.goto('/transactions');
    await expect(page.getByRole('button', { name: /tạo giao dịch/i }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đã xảy ra lỗi' })).toBeHidden();

    expect(pageErrors).toEqual([]);
  });
});
