import type { TextKey } from '../i18n/i18n.tsx';

/**
 * Navigation entries by role (SCR-02, FR-002, FR-003 AC2). The UI only hides what a role cannot use; the API still
 * checks every request (P-01a).
 */
export type Role = 'ADMIN' | 'VIEWER';

export interface NavItem {
  key: TextKey;
  path: string;
  icon: string;
  adminOnly: boolean;
}

export const NAV: readonly NavItem[] = [
  { key: 'assets', path: '/assets', icon: 'map', adminOnly: false },
  { key: 'dashboard', path: '/dashboard', icon: 'speedometer2', adminOnly: false },
  { key: 'categories', path: '/categories', icon: 'tags', adminOnly: true },
  { key: 'users', path: '/users', icon: 'people', adminOnly: true },
];

export function navFor(role: Role | undefined): NavItem[] {
  return NAV.filter((item) => !item.adminOnly || role === 'ADMIN');
}
