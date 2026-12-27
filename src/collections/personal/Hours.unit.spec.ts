import { describe, it, expect } from 'vitest';
import { validateBlocks, validateDay } from './Hours';

describe('validateDay', () => {
  it('accepts real days', () => {
    expect(validateDay('2026-12-27')).toBe(true);
    expect(validateDay('2028-02-29')).toBe(true);
  });

  it.each([undefined, null, '', '27/12/2026', '2026-12-27T00:00:00Z', '2026-02-29', '2026-13-01'])(
    'rejects %s',
    (value) => {
      expect(validateDay(value)).toBeTypeOf('string');
    },
  );
});

describe('validateBlocks', () => {
  it('accepts an empty day, a full day and touching blocks in any order', () => {
    expect(validateBlocks(undefined)).toBe(true);
    expect(validateBlocks([])).toBe(true);
    expect(validateBlocks([{ start: 0, end: 1440 }])).toBe(true);
    expect(
      validateBlocks([
        { start: 600, end: 630 },
        { start: 540, end: 600 },
      ]),
    ).toBe(true);
  });

  it('rejects overlapping blocks in any order', () => {
    expect(
      validateBlocks([
        { start: 600, end: 660 },
        { start: 540, end: 615 },
      ]),
    ).toContain('overlaps');
  });

  it('rejects blocks that do not end after they start', () => {
    expect(validateBlocks([{ start: 600, end: 600 }])).toContain('end after');
    expect(validateBlocks([{ start: 600, end: 540 }])).toContain('end after');
  });

  it('rejects fractions of a minute and values that are not a list', () => {
    expect(validateBlocks([{ start: 0.5, end: 15 }])).toContain('whole minutes');
    expect(validateBlocks('540-600')).toContain('list');
  });

  it('leaves incomplete rows to the field validation', () => {
    expect(validateBlocks([{}, { start: 540 }])).toBe(true);
  });
});
