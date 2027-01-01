import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/mock-api';

test.describe('Authentication & 401 Silent Refresh', () => {
  test('shows error on invalid credentials, logs in, and silently refreshes expired token on 401', async ({
    page,
  }) => {
    const api = await setupMockApi(page, {
      email: 'user@finwise.local',
      password: 'Password@123',
      fullName: 'Nguyễn Văn A',
    });

    await page.goto('/login');

    // Invalid password keeps user on /login and shows error feedback
    await page.locator('#login-email-input').fill('user@finwise.local');
    await page.locator('#login-password-input').fill('WrongPassword');
    await page.locator('#btn-login-submit').click();

    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/không chính xác/i)).toBeVisible();

    // Valid credentials redirect to dashboard
    await page.locator('#login-password-input').fill('Password@123');
    await page.locator('#btn-login-submit').click();

    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator('#btn-login-submit')).toBeHidden();

    // Simulate expired access token on next /wallets API call
    api.failNextProtectedRequestWith401('/wallets');
    await page.goto('/wallets');

    // Axios interceptor must refresh once and retry cleanly without logging out
    await expect.poll(() => api.getRefreshCount()).toBe(1);
    await expect(page).toHaveURL(/\/wallets/);
    await expect(page.getByText('Ví Tiền Mặt')).toBeVisible();
    await expect(page.getByText('Techcombank')).toBeVisible();
    await expect(api.getLastAuthHeader()).toContain('access-token-v');
  });
});
