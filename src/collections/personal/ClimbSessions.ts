import { authenticated } from '@/access/authenticated';
import LABELS from '@/LABELS';
import type { CollectionConfig } from 'payload';
import { CLIMB_SESSION_TYPES } from './ClimbCycles';
import { validateDay } from './Hours';

const ClimbSessions: CollectionConfig = {
  slug: 'climbSessions',
  admin: {
    group: LABELS.personal,
    useAsTitle: 'date',
    description: 'Logged in the app.',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  labels: {
    singular: 'Climbing Session',
    plural: 'Climbing Sessions',
  },
  defaultSort: '-date',
  fields: [
    {
      // Text for the same reason as in Hours: a day must not shift across timezones.
      name: 'date',
      type: 'text',
      required: true,
      unique: true,
      validate: validateDay,
      admin: { description: 'One entry per day, as yyyy-mm-dd.' },
    },
    // Not required: a session can be saved before its type is known.
    { name: 'type', type: 'select', options: CLIMB_SESSION_TYPES },
    {
      name: 'exercises',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        {
          name: 'sets',
          type: 'array',
          fields: [
            { name: 'amount', type: 'number', required: true },
            { name: 'kg', type: 'number', required: true },
            { name: 'done', type: 'checkbox' },
          ],
        },
      ],
    },
    { name: 'fitness', type: 'number', min: 1, max: 5 },
    { name: 'comment', type: 'textarea' },
    { name: 'skillDone', type: 'text', admin: { description: 'The skill that was practised, if any.' } },
    { name: 'finished', type: 'checkbox' },
    {
      name: 'removed',
      type: 'array',
      admin: { description: 'Exercises taken out that day. They do not count as skipped.' },
      fields: [{ name: 'name', type: 'text', required: true }],
    },
  ],
};

export default ClimbSessions;
