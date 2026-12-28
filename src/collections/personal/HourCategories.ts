import { authenticated } from '@/access/authenticated';
import LABELS from '@/LABELS';
import { APIError } from 'payload';
import type { CollectionBeforeDeleteHook, CollectionConfig } from 'payload';

/**
 * Checks that a value is a six-digit hex color.
 *
 * @param {unknown} value - The value to check.
 * @returns {true | string} `true` if it is a color such as "#3b82f6", otherwise the error message.
 */
export function validateColor(value: unknown): true | string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? true
    : 'Enter a hex color, e.g. #3b82f6.';
}

/**
 * Refuses to delete a category that logged hours still use.
 *
 * @param {Parameters<CollectionBeforeDeleteHook>[0]} args - The hook arguments; uses the category id and the request.
 * @returns {Promise<void>} Resolves if the category is unused.
 * @throws {APIError} If any day has a block with this category.
 */
export const preventDeleteInUse: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { totalDocs } = await req.payload.count({
    req,
    collection: 'hours',
    where: { 'blocks.category': { equals: id } },
  });
  if (totalDocs > 0) {
    throw new APIError('This category has logged hours. Archive it instead.', 409, undefined, true);
  }
};

const HourCategories: CollectionConfig = {
  slug: 'hourCategories',
  admin: {
    group: LABELS.personal,
    useAsTitle: 'label',
    defaultColumns: ['label', 'color', 'order', 'archived'],
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  defaultSort: 'order',
  hooks: {
    beforeDelete: [preventDeleteInUse],
  },
  fields: [
    {
      name: 'label',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'color',
      type: 'text',
      required: true,
      validate: validateColor,
      admin: {
        description: 'Hex color, e.g. #3b82f6.',
      },
    },
    {
      name: 'order',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: {
        description: 'Lower numbers come first.',
      },
    },
    {
      name: 'archived',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Not offered for new hours. Hours already logged keep it.',
      },
    },
  ],
};

export default HourCategories;
