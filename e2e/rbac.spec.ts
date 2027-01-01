import { expect, test } from '@playwright/test';
import { setupMockApi } from './helpers/mock-api';

test.describe('RBAC PermissionGate on Admin Control Center', () => {
  test('blocks regular user from /admin with AccessDenied screen', async ({ page }) => {
    const api = await setupMockApi(page, { role: 'USER' });
    await api.seedSession(page);

    await page.goto('/admin');

    await expect(page.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Về Trang chủ' })).toBeVisible();
    await expect(page.getByText('Trung tâm quản trị')).toBeHidden();
  });

  test('allows admin user with USER_READ to view Admin Dashboard KPI stats', async ({ page }) => {
    const api = await setupMockApi(page, {
      role: 'ADMIN',
      adminStats: {
        totalUsers: 42,
        activeUsers: 38,
        inactiveUsers: 3,
        deletedUsers: 1,
        totalRoles: 4,
      },
    });
    await api.seedSession(page);

    await page.goto('/admin');

    await expect(page.getByRole('heading', { name: 'Trung tâm quản trị' })).toBeVisible();
    await expect(page.getByText('Tổng người dùng')).toBeVisible();
    await expect(page.getByText('42')).toBeVisible();
    await expect(page.getByText('38')).toBeVisible();
  });
});
