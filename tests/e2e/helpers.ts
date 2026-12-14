import { expect, type APIRequestContext, type Page } from '@playwright/test';

/** E2E test data through the test-only seeding routes (P-13); names are unique per run and worker. */
export const PASSWORD = 'correct horse battery staple';

export interface TestUser {
  id: number;
  username: string;
  role: 'ADMIN' | 'VIEWER';
  fullName: string;
}

export async function createUser(request: APIRequestContext, role: 'ADMIN' | 'VIEWER', options: { active?: boolean; fullName?: string } = {}): Promise<TestUser> {
  const username = `e2e.${role.toLowerCase()}.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const fullName = options.fullName ?? (role === 'ADMIN' ? 'مسؤول الاختبار' : 'مستخدم الاختبار');
  const res = await request.post('/api/_test/users', { data: { username, role, fullName, active: options.active ?? true } });
  expect(res.status()).toBe(200);
  const { id } = (await res.json()) as { id: number };
  return { id, username, role, fullName };
}

/** Signs in through the API: the page's browser context gets the session cookie. */
export async function signedInAs(page: Page, role: 'ADMIN' | 'VIEWER'): Promise<TestUser> {
  const user = await createUser(page.request, role);
  const res = await page.request.post('/api/session', { data: { username: user.username, password: PASSWORD } });
  expect(res.status()).toBe(200);
  return user;
}

/** Changes a user's role or status as an Admin would (test-only route, P-13). */
export async function changeUser(request: APIRequestContext, id: number, change: { role?: 'ADMIN' | 'VIEWER'; active?: boolean }): Promise<void> {
  const res = await request.patch(`/api/_test/users/${id}`, { data: change });
  expect(res.status()).toBe(200);
}

/** A category made by the test-only seeding route (P-13); names are unique per run. Returns the ids and names. */
export async function createCategory(request: APIRequestContext, names: { nameAr?: string; nameEn?: string } = {}): Promise<{ id: number; nameAr: string; nameEn: string }> {
  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const nameAr = names.nameAr ?? `تصنيف ${stamp}`;
  const nameEn = names.nameEn ?? `Category ${stamp}`;
  const res = await request.post('/api/_test/categories', { data: { nameAr, nameEn } });
  expect(res.status()).toBe(200);
  const { id } = (await res.json()) as { id: number };
  return { id, nameAr, nameEn };
}

/** An asset made by the test-only seeding route; archived when asked. */
export async function createAsset(
  request: APIRequestContext,
  categoryId: number,
  options: { archived?: boolean; name?: string; status?: 'GOOD' | 'MAINT' | 'OUT'; lat?: number; lng?: number; registeredOn?: string } = {},
): Promise<{ id: number; number: string }> {
  const res = await request.post('/api/_test/assets', { data: { categoryId, ...options, archived: options.archived ?? false } });
  expect(res.status()).toBe(200);
  return (await res.json()) as { id: number; number: string };
}

/** The tests do not depend on the basemap provider: they choose "No basemap" (a plain background). Markers are DOM, so they still show. */
export async function noBasemap(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('ga-basemap', 'none'));
}
