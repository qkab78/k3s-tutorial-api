import env from '#start/env'
import type { SearchResult, TimelineEntry, SeriesTimeline } from '#services/jikan_service'

const BASE_URL = 'https://metron.cloud/api'
const MAX_RETRIES = 3
const INITIAL_BACKOFF_MS = 1000
const MAX_BACKOFF_MS = 60_000

// --- Metron API response types ---

interface MetronPaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

interface MetronSeriesListItem {
  id: number
  series: string
  year_began: number
  issue_count: number
  volume: number
  modified: string
}

interface MetronAssociatedSeries {
  id: number
  series: string
}

interface MetronGenericItem {
  id: number
  name: string
}

interface MetronSeriesDetail {
  id: number
  name: string
  sort_name: string
  series_type: MetronGenericItem
  status: string
  publisher: MetronGenericItem
  imprint: MetronGenericItem | null
  year_began: number
  year_end: number | null
  desc: string
  genres: MetronGenericItem[]
  associated: MetronAssociatedSeries[]
  issue_count: number
  volume: number
  cv_id: number | null
  resource_url: string
  modified: string
}

interface MetronIssueListItem {
  id: number
  number: string
  issue_name: string
  cover_date: string
  store_date: string | null
  image: string | null
  cover_hash: string
  modified: string
}

// --- Rate limit state ---

interface RateLimitState {
  burstRemaining: number
  burstReset: number
  sustainedRemaining: number
  sustainedReset: number
}

// --- Last-Modified cache for conditional requests ---

interface CachedResponse<T> {
  data: T
  lastModified: string
}

export default class MetronService {
  private readonly authHeader: string
  private rateLimit: RateLimitState = {
    burstRemaining: 20,
    burstReset: 0,
    sustainedRemaining: 5000,
    sustainedReset: 0,
  }
  private detailCache = new Map<string, CachedResponse<unknown>>()

  constructor(username?: string, password?: string) {
    const user = username ?? env.get('METRON_USERNAME') ?? ''
    const pass = password ?? env.get('METRON_PASSWORD') ?? ''

    if (!user || !pass) {
      throw new Error('Metron credentials are required (METRON_USERNAME, METRON_PASSWORD)')
    }

    this.authHeader = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`
  }

  async search(query: string, limit = 12): Promise<SearchResult[]> {
    const trimmed = query.trim()
    if (!trimmed) return []

    const data = await this.fetchJson<MetronPaginatedResponse<MetronSeriesListItem>>(
      `/series/?name=${encodeURIComponent(trimmed)}`
    )

    const items = data.results.slice(0, limit)
    const covers = await Promise.allSettled(
      items.map((s) => this.getSeriesCover(s.id))
    )
    return items.map((s, i) => {
      const result = covers[i]
      const cover = result.status === 'fulfilled' ? result.value : null
      return this.listItemToSearchResult(s, cover)
    })
  }

  async getSeriesById(id: number): Promise<MetronSeriesDetail> {
    return this.fetchJson<MetronSeriesDetail>(`/series/${id}/`)
  }

  private async getSeriesCover(seriesId: number): Promise<string | null> {
    try {
      const data = await this.fetchJson<MetronPaginatedResponse<MetronIssueListItem>>(
        `/issue/?series_id=${seriesId}&ordering=cover_date`
      )
      return data.results[0]?.image ?? null
    } catch {
      return null
    }
  }

  async getTimeline(id: number): Promise<SeriesTimeline> {
    const root = await this.getSeriesById(id)

    const visited = new Map<number, MetronSeriesDetail>()
    visited.set(root.id, root)

    // BFS through associated series — batches of 2 to stay within burst window
    const queue = root.associated.map((a) => a.id).filter((aid) => !visited.has(aid))
    const fetched: MetronSeriesDetail[] = []
    const BATCH_SIZE = 2

    while (queue.length > 0) {
      const batch = queue.splice(0, BATCH_SIZE).filter((aid) => !visited.has(aid))
      if (batch.length === 0) continue

      const results = await Promise.allSettled(
        batch.map((aid) => this.getSeriesById(aid))
      )

      for (const result of results) {
        if (result.status !== 'fulfilled') continue
        const series = result.value
        if (visited.has(series.id)) continue
        visited.set(series.id, series)
        fetched.push(series)

        for (const assoc of series.associated) {
          if (!visited.has(assoc.id)) {
            queue.push(assoc.id)
          }
        }
      }
    }

    const allSeries = [root, ...fetched]
    const covers = await Promise.allSettled(
      allSeries.map((s) => this.getSeriesCover(s.id))
    )
    const coverMap = new Map<number, string | null>()
    allSeries.forEach((s, i) => {
      const result = covers[i]
      coverMap.set(s.id, result.status === 'fulfilled' ? result.value : null)
    })

    const entries: TimelineEntry[] = [
      this.toTimelineEntry(root, [{ type: 'main', relation: 'Serie principale' }], coverMap.get(root.id) ?? null),
      ...fetched.map((series) =>
        this.toTimelineEntry(series, [{ type: 'related', relation: 'Serie associee' }], coverMap.get(series.id) ?? null)
      ),
    ]

    entries.sort((a, b) => this.compareTimelineEntries(a, b))

    const rootCover = coverMap.get(root.id) ?? null
    const rootResult = this.toSearchResult(root)
    rootResult.image = rootCover

    return {
      root: rootResult,
      entries,
    }
  }

  private listItemToSearchResult(series: MetronSeriesListItem, image: string | null): SearchResult {
    return {
      id: series.id,
      title: series.series,
      type: 'Comic',
      image,
      year: series.year_began,
      synopsis: null,
      status: null,
    }
  }

  private toSearchResult(series: MetronSeriesDetail): SearchResult {
    return {
      id: series.id,
      title: series.name,
      type: series.series_type.name,
      image: null,
      year: series.year_began,
      synopsis: series.desc || null,
      status: series.status,
    }
  }

  private toTimelineEntry(
    series: MetronSeriesDetail,
    relations: { type: 'main' | 'related'; relation: string }[],
    image: string | null
  ): TimelineEntry {
    return {
      id: series.id,
      title: series.name,
      type: series.series_type.name,
      status: series.status,
      volumes: series.volume,
      chapters: series.issue_count,
      startDate: `${series.year_began}-01-01`,
      endDate: series.year_end ? `${series.year_end}-01-01` : null,
      year: series.year_began,
      image,
      synopsis: series.desc || null,
      url: series.resource_url,
      relations,
    }
  }

  private compareTimelineEntries(a: TimelineEntry, b: TimelineEntry): number {
    const ta = a.startDate ? Date.parse(a.startDate) : Number.POSITIVE_INFINITY
    const tb = b.startDate ? Date.parse(b.startDate) : Number.POSITIVE_INFINITY
    if (ta !== tb) return ta - tb
    return a.title.localeCompare(b.title)
  }

  private async checkRateLimit(): Promise<void> {
    const now = Date.now() / 1000

    if (this.rateLimit.burstRemaining <= 0 && this.rateLimit.burstReset > now) {
      const waitMs = (this.rateLimit.burstReset - now) * 1000
      await new Promise((resolve) => setTimeout(resolve, waitMs))
    }

    if (this.rateLimit.sustainedRemaining <= 0 && this.rateLimit.sustainedReset > now) {
      throw new Error('Metron daily rate limit reached. Try again later.')
    }
  }

  private updateRateLimit(headers: Headers): void {
    const burstRemaining = headers.get('X-RateLimit-Burst-Remaining')
    const burstReset = headers.get('X-RateLimit-Burst-Reset')
    const sustainedRemaining = headers.get('X-RateLimit-Sustained-Remaining')
    const sustainedReset = headers.get('X-RateLimit-Sustained-Reset')

    if (burstRemaining) this.rateLimit.burstRemaining = Number.parseInt(burstRemaining, 10)
    if (burstReset) this.rateLimit.burstReset = Number.parseInt(burstReset, 10)
    if (sustainedRemaining) this.rateLimit.sustainedRemaining = Number.parseInt(sustainedRemaining, 10)
    if (sustainedReset) this.rateLimit.sustainedReset = Number.parseInt(sustainedReset, 10)
  }

  private async fetchJson<T>(endpoint: string, attempt = 0): Promise<T> {
    await this.checkRateLimit()

    const headers: Record<string, string> = {
      'Authorization': this.authHeader,
      'Accept': 'application/json',
      'User-Agent': 'ComicsTimeline/0.1.0',
    }

    // Conditional request: send If-Modified-Since for detail endpoints
    const cached = this.detailCache.get(endpoint)
    if (cached) {
      headers['If-Modified-Since'] = cached.lastModified
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, { headers })

    this.updateRateLimit(response.headers)

    // 304 Not Modified — return cached data (does not count against quota)
    if (response.status === 304 && cached) {
      return cached.data as T
    }

    // 429 — wait for Retry-After then retry
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After')
      const waitMs = retryAfter ? (Number.parseInt(retryAfter, 10) + 1) * 1000 : 60_000
      await new Promise((resolve) => setTimeout(resolve, waitMs))
      return this.fetchJson<T>(endpoint, 0)
    }

    // 5xx — retry with exponential backoff
    if (response.status >= 500 && attempt < MAX_RETRIES) {
      const backoff = Math.min(INITIAL_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS)
      await new Promise((resolve) => setTimeout(resolve, backoff))
      return this.fetchJson<T>(endpoint, attempt + 1)
    }

    // 4xx (except 429) — do not retry, throw immediately
    if (!response.ok) {
      throw new Error(`Metron request failed (${response.status} ${response.statusText})`)
    }

    const data = (await response.json()) as T

    // Cache Last-Modified for detail endpoints (paths like /series/123/)
    const lastModified = response.headers.get('Last-Modified')
    if (lastModified) {
      this.detailCache.set(endpoint, { data, lastModified })
    }

    return data
  }
}
