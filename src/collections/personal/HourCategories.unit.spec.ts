import { describe, it, expect, vi } from 'vitest';
import { preventDeleteInUse, validateColor } from './HourCategories';

describe('validateColor', () => {
  it('accepts six-digit hex colors', () => {
    expect(validateColor('#3b82f6')).toBe(true);
    expect(validateColor('#3B82F6')).toBe(true);
  });

  it.each([undefined, null, '', 'blue', '3b82f6', '#fff', '#3b82f6ff', '#3b82fg'])(
    'rejects %s',
    (value) => {
      expect(validateColor(value)).toBeTypeOf('string');
    },
  );
});

describe('preventDeleteInUse', () => {
  /**
   * Runs the hook for category 7 against a fake database.
   *
   * @param {number} totalDocs - How many days use the category.
   * @returns {{ count: ReturnType<typeof vi.fn>; result: Promise<unknown> }} The fake count and the hook's result.
   */
  function run(totalDocs: number) {
    const count = vi.fn().mockResolvedValue({ totalDocs });
    const args = { id: 7, req: { payload: { count } } };
    const result = Promise.resolve(
      preventDeleteInUse(args as unknown as Parameters<typeof preventDeleteInUse>[0]),
    );
    return { count, result };
  }

  it('allows deleting an unused category', async () => {
    const { count, result } = run(0);
    await expect(result).resolves.toBeUndefined();
    expect(count).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'hours',
        where: { 'blocks.category': { equals: 7 } },
      }),
    );
  });

  it('refuses to delete a category with logged hours', async () => {
    await expect(run(1).result).rejects.toThrow('Archive it instead');
  });
});
