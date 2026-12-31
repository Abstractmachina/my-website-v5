import { authenticated } from '@/access/authenticated';
import LABELS from '@/LABELS';
import type { CollectionConfig } from 'payload';
import { validateDay } from './Hours';

/**
 * Checks a day that may be unknown, such as that of an old send.
 *
 * @param {unknown} value - The value to check.
 * @returns {true | string} `true` if it is empty or a real day, otherwise the error message.
 */
export function validateOptionalDay(value: unknown): true | string {
  return value === undefined || value === null || value === '' ? true : validateDay(value);
}

const Climbs: CollectionConfig = {
  slug: 'climbs',
  admin: {
    group: LABELS.personal,
    useAsTitle: 'name',
    defaultColumns: ['name', 'grade', 'sent'],
    description: 'Outdoor sends and projects.',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  labels: {
    singular: 'Climb',
    plural: 'Climbs',
  },
  fields: [
    {
      name: 'key',
      type: 'text',
      required: true,
      unique: true,
      admin: { description: 'Made by the app. For an entry of your own, use anything not used yet.' },
    },
    { name: 'name', type: 'text' },
    { name: 'grade', type: 'text', required: true },
    { name: 'angle', type: 'text' },
    { name: 'holdType', type: 'text' },
    { name: 'sent', type: 'checkbox' },
    {
      name: 'days',
      type: 'array',
      admin: { description: 'Every day it was tried.' },
      fields: [
        { name: 'date', type: 'text', validate: validateOptionalDay },
        { name: 'sent', type: 'checkbox' },
        { name: 'stoppedBy', type: 'text' },
      ],
    },
  ],
};

export default Climbs;
