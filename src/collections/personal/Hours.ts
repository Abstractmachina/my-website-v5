import { authenticated } from '@/access/authenticated';
import LABELS from '@/LABELS';
import type { CollectionConfig } from 'payload';

const MINUTES_PER_DAY = 1440;

/**
 * Checks that a value is an existing calendar day.
 *
 * @param {unknown} value - The value to check.
 * @returns {true | string} `true` if it is a real day as "yyyy-mm-dd", otherwise the error message.
 */
export function validateDay(value: unknown): true | string {
  const message = 'Enter an existing day as yyyy-mm-dd.';
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return message;

  // Depending on the day, an impossible date is either invalid or rolls over to the next month.
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value) ? true : message;
}

/**
 * Checks that the blocks of a day are whole minutes, end after they start and do not overlap.
 *
 * @param {unknown} value - The block rows. Rows without a start or end are left to the fields' own validation.
 * @returns {true | string} `true` if the blocks fit together, otherwise the error message.
 */
export function validateBlocks(value: unknown): true | string {
  if (value === undefined || value === null) return true;
  if (!Array.isArray(value)) return 'Blocks must be a list.';

  const blocks = (value as { start?: unknown; end?: unknown }[])
    .filter(
      (block): block is { start: number; end: number } =>
        typeof block?.start === 'number' && typeof block?.end === 'number',
    )
    .sort((a, b) => a.start - b.start);

  for (const [i, { start, end }] of blocks.entries()) {
    if (!Number.isInteger(start) || !Number.isInteger(end)) return 'Use whole minutes.';
    if (end <= start) return `Block ${start} to ${end} must end after it starts.`;
    if (i > 0 && start < blocks[i - 1].end) return `Block ${start} to ${end} overlaps another block.`;
  }
  return true;
}

const Hours: CollectionConfig = {
  slug: 'hours',
  admin: {
    group: LABELS.personal,
    useAsTitle: 'date',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  labels: {
    singular: 'Hours',
    plural: 'Hours',
  },
  defaultSort: '-date',
  fields: [
    {
      // Text, because a date field stores a moment in time, which can shift the day across timezones.
      name: 'date',
      type: 'text',
      required: true,
      unique: true,
      validate: validateDay,
      admin: {
        description: 'One entry per day, as yyyy-mm-dd.',
      },
    },
    {
      name: 'blocks',
      type: 'array',
      validate: validateBlocks,
      fields: [
        {
          name: 'start',
          type: 'number',
          required: true,
          min: 0,
          max: MINUTES_PER_DAY,
          admin: {
            step: 15,
            description: 'Minutes since midnight, e.g. 540 for 09:00.',
          },
        },
        {
          name: 'end',
          type: 'number',
          required: true,
          min: 0,
          max: MINUTES_PER_DAY,
          admin: {
            step: 15,
            description: 'Minutes since midnight, not included. 1440 is the end of the day.',
          },
        },
        {
          // Keep in step with HOUR_CATEGORIES in my-expense-app.
          name: 'category',
          type: 'select',
          required: true,
          options: ['PhD', 'Coding', 'Reading', 'Admin'],
        },
      ],
    },
  ],
};

export default Hours;
