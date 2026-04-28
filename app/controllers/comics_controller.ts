import type { HttpContext } from '@adonisjs/core/http'
import JikanService from '#services/jikan_service'

export default class ComicsController {
  /**
   * Render the search results page for a given query.
   *
   * Accepts `?q=<title>` and renders the `search` Inertia page with the list
   * of matching seriess coming from the Jikan API.
   */
  async search({ request, inertia }: HttpContext) {
    const query = (request.input('q') ?? '').toString().trim()
    if (!query) {
      return inertia.render('search', { query, results: [], error: null })
    }

    const service = new JikanService()
    try {
      const results = await service.search(query)
      return inertia.render('search', { query, results, error: null })
    } catch (error) {
      return inertia.render('search', { query, results: [], error: (error as Error).message })
    }
  }

  /**
   * Render the chronology of a specific series, identified by its MyAnimeList id.
   */
  async show({ params, inertia, response }: HttpContext) {
    const id = Number.parseInt(params.id, 10)
    if (!Number.isFinite(id) || id <= 0) {
      return response.badRequest({ error: 'Invalid series id' })
    }

    const service = new JikanService()
    try {
      const timeline = await service.getTimeline(id)
      return inertia.render('timeline', { id, timeline, error: null })
    } catch (error) {
      return inertia.render('timeline', { id, timeline: null, error: (error as Error).message })
    }
  }

  /**
   * JSON endpoint used by the home page autocomplete.
   */
  async suggest({ request, response }: HttpContext) {
    const query = (request.input('q') ?? '').toString().trim()
    if (!query) {
      return response.json({ results: [] })
    }

    const service = new JikanService()
    try {
      const results = await service.search(query, 6)
      return response.json({ results })
    } catch (error) {
      return response.status(502).json({ error: (error as Error).message })
    }
  }

  /**
   * JSON endpoint for search results.
   */
  async apiSearch({ request, response }: HttpContext) {
    const query = (request.input('q') ?? '').toString().trim()
    if (!query) {
      return response.json({ results: [] })
    }

    const service = new JikanService()
    try {
      const results = await service.search(query)
      return response.json({ results })
    } catch (error) {
      return response.status(502).json({ error: (error as Error).message })
    }
  }

  /**
   * JSON endpoint for timeline data.
   */
  async apiTimeline({ params, response }: HttpContext) {
    const id = Number.parseInt(params.id, 10)
    if (!Number.isFinite(id) || id <= 0) {
      return response.badRequest({ error: 'Invalid series id' })
    }

    const service = new JikanService()
    try {
      const timeline = await service.getTimeline(id)
      return response.json({ timeline })
    } catch (error) {
      return response.status(502).json({ error: (error as Error).message })
    }
  }
}
