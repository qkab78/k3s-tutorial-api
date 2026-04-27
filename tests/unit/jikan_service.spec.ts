import { test } from '@japa/runner'
import JikanService from '#services/jikan_service'

const mangaPayload = {
  data: {
    mal_id: 1,
    title: 'Berserk',
    type: 'Manga',
    status: 'Publishing',
    images: { jpg: { image_url: 'https://example.com/berserk.jpg' } },
    published: { from: '1989-08-25T00:00:00+00:00', to: null, prop: { from: { year: 1989 } } },
    relations: [
      {
        relation: 'Side Story',
        entry: [{ mal_id: 2, type: 'manga', name: 'Berserk: The Prototype' }],
      },
    ],
  },
}

const prototypePayload = {
  data: {
    mal_id: 2,
    title: 'Berserk: The Prototype',
    type: 'Manga',
    status: 'Finished',
    images: { jpg: { image_url: 'https://example.com/prototype.jpg' } },
    published: { from: '1988-11-26T00:00:00+00:00', to: null, prop: { from: { year: 1988 } } },
    relations: [],
  },
}

const searchPayload = {
  data: [
    {
      mal_id: 1,
      title: 'Berserk',
      type: 'Manga',
      status: 'Publishing',
      images: { jpg: { image_url: 'https://example.com/berserk.jpg' } },
      published: { from: '1989-08-25T00:00:00+00:00', prop: { from: { year: 1989 } } },
      synopsis: 'Guts versus the world.',
    },
  ],
}

function mockFetch(map: Record<string, unknown>) {
  return async (input: URL | string) => {
    const url = typeof input === 'string' ? input : input.toString()
    for (const [pattern, payload] of Object.entries(map)) {
      if (url.includes(pattern)) {
        return new Response(JSON.stringify(payload), { status: 200 })
      }
    }
    return new Response(JSON.stringify({ error: 'unmocked: ' + url }), { status: 404 })
  }
}

test.group('JikanService', (group) => {
  let originalFetch: typeof fetch

  group.each.setup(() => {
    originalFetch = global.fetch
  })

  group.each.teardown(() => {
    global.fetch = originalFetch
  })

  test('search returns normalised entries', async ({ assert }) => {
    global.fetch = mockFetch({ '/manga?': searchPayload }) as unknown as typeof fetch
    const service = new JikanService('https://example.test/v4')

    const results = await service.search('Berserk')

    assert.lengthOf(results, 1)
    assert.equal(results[0].title, 'Berserk')
    assert.equal(results[0].year, 1989)
  })

  test('getTimeline orders entries by start date ascending', async ({ assert }) => {
    global.fetch = mockFetch({
      '/manga/1/full': mangaPayload,
      '/manga/2/full': prototypePayload,
    }) as unknown as typeof fetch
    const service = new JikanService('https://example.test/v4')

    const timeline = await service.getTimeline(1)

    assert.lengthOf(timeline.entries, 2)
    assert.equal(timeline.entries[0].title, 'Berserk: The Prototype')
    assert.equal(timeline.entries[1].title, 'Berserk')
    assert.equal(timeline.entries[1].relations[0].type, 'main')
  })
})
