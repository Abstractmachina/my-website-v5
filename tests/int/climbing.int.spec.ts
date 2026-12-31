// @vitest-environment node
import { randomUUID } from 'crypto'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import qs from 'qs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

// This test writes and deletes, and .env can point to production.
const { hostname } = new URL(process.env.DATABASE_URL || 'postgres://unset')
const isLocalDatabase = ['localhost', '127.0.0.1'].includes(hostname)

type Doc = Record<string, unknown>

// What the taos-log app sends, including its empty values.
const entries = [
  {
    slug: 'climbCycles',
    field: 'number',
    doc: {
      number: 9001,
      start: '2026-12-22',
      rounds: 4,
      roundDays: [{ type: 'strength' }, { type: null }, { type: 'powerEndurance' }],
      easyLastRound: true,
      skillFocus: 'Hip movement',
      exercises: [
        { session: 'strength', name: 'Max hangs', sets: 5, amount: 10, kg: 12.5 },
        { session: 'power', name: 'Pull-ups', sets: 3, amount: 5, kg: -10 },
      ],
      targets: [{ name: 'Max hangs', perRound: 0 }],
      plannedDays: [{ date: '2026-12-22', type: 'outdoor' }],
    },
    change: { rounds: 3, roundDays: [{ type: 'free' }], plannedDays: [] },
  },
  {
    slug: 'climbSessions',
    field: 'date',
    doc: {
      date: '2001-01-01',
      type: null,
      exercises: [
        {
          name: 'Max hangs',
          sets: [
            { amount: 10, kg: 12.5, done: true },
            { amount: 10, kg: -5, done: false },
          ],
        },
        { name: 'Deadlift', sets: [] },
      ],
      fitness: null,
      comment: '',
      skillDone: null,
      finished: false,
      removed: [{ name: 'Pull-ups' }],
    },
    change: { type: 'test', exercises: [], fitness: 5, comment: 'Good', finished: true, removed: [] },
  },
  {
    slug: 'climbs',
    field: 'key',
    doc: {
      key: 'int-test-climb',
      name: '',
      grade: '7A',
      angle: null,
      holdType: null,
      sent: false,
      days: [{ date: null, sent: false, stoppedBy: null }],
    },
    change: { name: 'Slab', sent: true, days: [{ date: '2026-12-22', sent: true, stoppedBy: 'Skin' }] },
  },
] satisfies { slug: string; field: string; doc: Doc; change: Doc }[]

describe.skipIf(!isLocalDatabase)('climbing REST API', () => {
  const apiKey: string = randomUUID()
  const email = `${apiKey}@example.com`
  let payload: Payload

  /**
   * Sends a request to the REST API the way the app does.
   *
   * @param {string} path - The path after "/api/".
   * @param {string} method - The HTTP method.
   * @param {Doc} [body] - The data to send.
   * @param {string} [key] - The API key; empty sends none.
   * @returns {Promise<{ status: number; docs?: Doc[] }>} The status and the found documents.
   */
  async function request(path: string, method: string, body?: Doc, key = apiKey) {
    const response = await handleEndpoints({
      config,
      request: new Request(`http://localhost:3000/api/${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...(key && { Authorization: `users API-Key ${key}` }) },
        body: body && JSON.stringify(body),
      }),
    })
    const { docs } = (await response.json()) as { docs?: Doc[] }
    return { status: response.status, docs }
  }

  beforeAll(async () => {
    payload = await getPayload({ config })
    await payload.create({ collection: 'users', data: { email, password: randomUUID(), enableAPIKey: true, apiKey } })
  }, 60_000)

  afterAll(async () => {
    await payload?.delete({ collection: 'users', where: { email: { equals: email } } })
    await payload?.destroy()
  })

  it.each(entries)('stores, updates and deletes $slug by $field', async ({ slug, field, doc, change }) => {
    const byField = `${slug}${qs.stringify(
      { where: { [field]: { equals: (doc as Doc)[field] } }, depth: 0 },
      { addQueryPrefix: true },
    )}`
    const all = `${slug}?depth=0&pagination=false`
    await request(byField, 'DELETE')

    // The app updates first, and creates only if that found nothing.
    expect(await request(byField, 'PATCH', doc)).toEqual({ status: 200, docs: [] })
    expect((await request(`${slug}?depth=0`, 'POST', doc)).status).toBe(201)
    expect((await request(all, 'GET')).docs).toEqual([expect.objectContaining(withRowIds(doc))])

    // A repeated save must not add a second entry, and lists are replaced as a whole.
    const changed = { ...doc, ...change }
    for (let i = 0; i < 2; i++) expect((await request(byField, 'PATCH', changed)).docs).toHaveLength(1)
    expect((await request(all, 'GET')).docs).toEqual([expect.objectContaining(withRowIds(changed))])
    expect((await request(`${slug}?depth=0`, 'POST', doc)).status).toBe(400)

    expect((await request(byField, 'DELETE')).status).toBe(200)
    expect((await request(byField, 'DELETE')).status).toBe(200)
    expect((await request(all, 'GET')).docs).toEqual([])
  })

  it.each(entries)('refuses $slug without an API key', async ({ slug, doc }) => {
    expect((await request(slug, 'GET', undefined, '')).status).toBe(403)
    expect((await request(slug, 'POST', doc, '')).status).toBe(403)
  })
})

/**
 * Lets every list row also have the id that Payload adds.
 *
 * @param {Doc} doc - The document as sent.
 * @returns {Doc} The document to compare with.
 */
function withRowIds(doc: Doc): Doc {
  return Object.fromEntries(
    Object.entries(doc).map(([name, value]) => [
      name,
      Array.isArray(value) ? value.map((row: Doc) => expect.objectContaining(withRowIds(row))) : value,
    ]),
  )
}
