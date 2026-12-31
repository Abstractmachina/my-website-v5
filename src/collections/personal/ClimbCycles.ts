import { authenticated } from '@/access/authenticated';
import LABELS from '@/LABELS';
import type { CollectionConfig, SelectField } from 'payload';
import { validateDay } from './Hours';

/** The kinds of climbing sessions. The app depends on the values. */
export const CLIMB_SESSION_TYPES = [
  { label: 'Strength', value: 'strength' },
  { label: 'Power', value: 'power' },
  { label: 'Power endurance', value: 'powerEndurance' },
  { label: 'Test', value: 'test' },
  { label: 'Free', value: 'free' },
  { label: 'Outdoor', value: 'outdoor' },
] satisfies SelectField['options'];

const ClimbCycles: CollectionConfig = {
  slug: 'climbCycles',
  admin: {
    group: LABELS.personal,
    useAsTitle: 'number',
    description: 'Planned in the app.',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    update: authenticated,
  },
  labels: {
    singular: 'Climbing Cycle',
    plural: 'Climbing Cycles',
  },
  defaultSort: '-number',
  fields: [
    // The app finds a cycle by its number.
    { name: 'number', type: 'number', required: true, unique: true, min: 1 },
    {
      name: 'start',
      type: 'text',
      required: true,
      validate: validateDay,
      admin: { description: 'First day, as yyyy-mm-dd.' },
    },
    { name: 'rounds', type: 'number', required: true, min: 1 },
    {
      name: 'roundDays',
      type: 'array',
      admin: { description: 'One row per day of a round. No type means rest.' },
      fields: [{ name: 'type', type: 'select', options: CLIMB_SESSION_TYPES }],
    },
    { name: 'easyLastRound', type: 'checkbox' },
    { name: 'skillFocus', type: 'text', required: true },
    {
      name: 'exercises',
      type: 'array',
      admin: { description: 'The plan of each session type.' },
      fields: [
        { name: 'session', type: 'select', required: true, options: CLIMB_SESSION_TYPES.slice(0, 3) },
        { name: 'name', type: 'text', required: true },
        { name: 'sets', type: 'number', required: true, min: 1 },
        { name: 'amount', type: 'number', required: true, admin: { description: 'Per set, e.g. reps or seconds.' } },
        { name: 'kg', type: 'number', required: true, admin: { description: 'Negative for assistance.' } },
      ],
    },
    {
      name: 'targets',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'perRound', type: 'number', required: true, min: 0 },
      ],
    },
    {
      name: 'plannedDays',
      type: 'array',
      fields: [
        { name: 'date', type: 'text', required: true, validate: validateDay },
        { name: 'type', type: 'select', required: true, options: CLIMB_SESSION_TYPES },
      ],
    },
  ],
};

export default ClimbCycles;
