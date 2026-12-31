import { describe, expect, it } from 'vitest';
import { validateOptionalDay } from './Climbs';

describe('validateOptionalDay', () => {
  it('accepts a real day or none', () => {
    for (const value of [undefined, null, '', '2026-12-22']) expect(validateOptionalDay(value)).toBe(true);
  });

  it('refuses anything else', () => {
    for (const value of ['2026-02-30', '22.12.2026', 5]) expect(validateOptionalDay(value)).toEqual(expect.any(String));
  });
});
