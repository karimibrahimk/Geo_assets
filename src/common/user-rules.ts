import { rules, type TextRule } from './rules.ts';

/**
 * Field rules for users (tech spec P-02, BR-05, BR-17, BR-19), shared by the server and the screens so the instant
 * message and the server answer agree. Order: trim names → required → length (code points) → format.
 * Limits come from `shared/rules.json`.
 */
export interface FieldIssue {
  field: string;
  code: 'REQUIRED' | 'TOO_SHORT' | 'TOO_LONG' | 'FORMAT' | 'INVALID_ROLE' | 'INVALID_CATEGORY' | 'INVALID_STATUS' | 'OUTSIDE_KSA' | 'RANGE';
  params?: { min: number; max: number };
}

export const ROLES = ['ADMIN', 'VIEWER'] as const;
export type RoleValue = (typeof ROLES)[number];

/** Length in code points (one emoji is one character, not two). */
export const lengthOf = (text: string): number => [...text].length;

export const normaliseName = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export function checkText(field: string, value: string, rule: TextRule, trimmedRequired: boolean): FieldIssue | undefined {
  if (trimmedRequired && value === '') return { field, code: 'REQUIRED' };
  const length = lengthOf(value);
  const params = { min: rule.min, max: rule.max };
  if (length < rule.min) return { field, code: 'TOO_SHORT', params };
  if (length > rule.max) return { field, code: 'TOO_LONG', params };
  if (rule.pattern && !new RegExp(rule.pattern).test(value)) return { field, code: 'FORMAT', params };
  return undefined;
}

export const checkUsername = (value: string): FieldIssue | undefined => checkText('username', value, rules.username, true);
export const checkFullName = (value: string): FieldIssue | undefined => checkText('fullName', value, rules.fullName, true);

/** The password is never trimmed (DEC-49). Empty is REQUIRED; the blocklist is checked on the server only. */
export function checkPassword(value: unknown): FieldIssue | undefined {
  if (typeof value !== 'string' || value === '') return { field: 'password', code: 'REQUIRED' };
  return checkText('password', value, rules.password, false);
}

export function checkRole(value: unknown): FieldIssue | undefined {
  if (value === undefined || value === null || value === '') return { field: 'role', code: 'REQUIRED' };
  return ROLES.includes(value as RoleValue) ? undefined : { field: 'role', code: 'INVALID_ROLE' };
}

export const checkCategoryName = (field: 'nameAr' | 'nameEn', value: string): FieldIssue | undefined => checkText(field, value, rules.categoryName, true);
