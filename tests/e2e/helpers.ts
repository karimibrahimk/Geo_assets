import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** E2E test data through the test-only seeding routes (P-13); names are unique per run and worker. */
export const PASSWORD = 'correct horse battery staple';

export interface TestUser {
  username: string;
  role: 'ADMIN' | 'VIEWER';
  fullName: string;
}

export async function createUser(request: APIRequestContext, role: 'ADMIN' | 'VIEWER', options: { active?: boolean; fullName?: string } = {}): Promise<TestUser> {
  const username = `e2e.${role.toLowerCase()}.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const fullName = options.fullName ?? (role === 'ADMIN' ? 'مسؤول الاختبار' : 'مستخدم الاختبار');
  const res = await request.post('/api/_test/users', { data: { username, role, fullName, active: options.active ?? true } });
  expect(res.status()).toBe(200);
  return { username, role, fullName };
}

/** Signs in through the API: the page's browser context gets the session cookie. */
export async function signedInAs(page: Page, role: 'ADMIN' | 'VIEWER'): Promise<TestUser> {
  const user = await createUser(page.request, role);
  const res = await page.request.post('/api/session', { data: { username: user.username, password: PASSWORD } });
  expect(res.status()).toBe(200);
  return user;
}
