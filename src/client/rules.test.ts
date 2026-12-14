import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { rules } from './rules';

// P-14: the client reads every value of shared/rules.json, unchanged. The server has the same test (RulesParityTests).
describe('shared rules', () => {
  it('client reads every value of the shared rules file', () => {
    const file: unknown = JSON.parse(readFileSync(new URL('../../shared/rules.json', import.meta.url), 'utf8'));
    expect(rules).toStrictEqual(file);
  });

  it('username pattern accepts the allowed characters only (BR-05)', () => {
    const pattern = new RegExp(rules.username.pattern ?? '');
    expect(pattern.test('k.ibrahim_2-x')).toBe(true);
    expect(pattern.test('كريم')).toBe(false);
    expect(pattern.test('a b')).toBe(false);
  });
});
