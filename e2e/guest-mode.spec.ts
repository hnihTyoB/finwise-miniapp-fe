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

    // Lands on Home dashboard in Guest Mode with rich multi-point charts
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByText(/khách trải nghiệm|dữ liệu mẫu|dùng thử/i).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đã xảy ra lỗi' })).toBeHidden();

    // CashFlowChart renders multi-point SVG path (contains multiple "L" line segments)
    await expect
      .poll(async () => {
        const paths = await page.locator('svg path[d*="L"]').evaluateAll((els) =>
          els
            .map((el) => el.getAttribute('d') || '')
            .filter((d) => (d.match(/L/g) || []).length >= 5),
        );
        return paths.length;
      })
      .toBeGreaterThanOrEqual(1);

    // CategoryDistribution donut chart displays all 6 expense categories
    for (const categoryName of [
      'Ăn uống',
      'Mua sắm',
      'Giải trí & Du lịch',
      'Hóa đơn & Tiện ích',
      'Sức khỏe & Giáo dục',
      'Di chuyển',
    ]) {
      await expect(page.getByText(categoryName).first()).toBeVisible();
    }

    // Navigate to Forecast and verify runway SVG chart renders and updates with 90-day horizon
    await page.goto('/forecast');
    await expect(page.getByRole('heading', { name: 'Đã xảy ra lỗi' })).toBeHidden();
    const forecastChart = page.locator('svg[role="img"]').first();
    await expect(forecastChart).toBeVisible();
    await expect(forecastChart.locator('path[d*="L"]')).toBeVisible();
    await page.getByRole('button', { name: /90/ }).click();
    await expect(forecastChart.locator('path[d*="L"]')).toBeVisible();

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
