import type { HttpContext } from '@adonisjs/core/http'
import cache from '@adonisjs/cache/services/main'
import JikanService from '#services/jikan_service'
import MetronService from '#services/metron_service'

type Source = 'manga' | 'comics'

const jikanService = new JikanService()
let metronService: MetronService | null = null

function getMetronService(): MetronService {
  if (!metronService) {
    metronService = new MetronService()
  }
  return metronService
}

export default class ComicsController {
  private resolveSource(request: HttpContext['request']): Source {
    const raw = (request.input('source') ?? 'manga').toString()
    return raw === 'comics' ? 'comics' : 'manga'
  }

  private getService(source: Source): JikanService | MetronService {
    return source === 'comics' ? getMetronService() : jikanService
  }

  async search({ request, inertia }: HttpContext) {
    const query = (request.input('q') ?? '').toString().trim()
    const source = this.resolveSource(request)

    if (!query) {
      return inertia.render('search', { query, source, results: [], error: null })
    }

    try {
      const results = await cache.getOrSet({
        key: `search:${source}:${query}`,
        factory: () => this.getService(source).search(query),
        ttl: '30m',
      })
      return inertia.render('search', { query, source, results, error: null })
    } catch (error) {
      return inertia.render('search', { query, source, results: [], error: (error as Error).message })
    }
  }

  async show({ params, request, inertia, response }: HttpContext) {
    const id = Number.parseInt(params.id, 10)
    if (!Number.isFinite(id) || id <= 0) {
      return response.badRequest({ error: 'Invalid series id' })
    }

    const source = this.resolveSource(request)
    try {
      const timeline = await cache.getOrSet({
        key: `timeline:${source}:${id}`,
        factory: () => this.getService(source).getTimeline(id),
        ttl: '30m',
      })
      return inertia.render('timeline', { id, source, timeline, error: null })
    } catch (error) {
      return inertia.render('timeline', { id, source, timeline: null, error: (error as Error).message })
    }
  }

  async suggest({ request, response }: HttpContext) {
    const query = (request.input('q') ?? '').toString().trim()
    if (!query) {
      return response.json({ results: [] })
    }

    const source = this.resolveSource(request)
    try {
      const results = await cache.getOrSet({
        key: `suggest:${source}:${query}`,
        factory: () => this.getService(source).search(query, 6),
        ttl: '30m',
      })
      return response.json({ results })
    } catch (error) {
      return response.status(502).json({ error: (error as Error).message })
    }
  }
}
