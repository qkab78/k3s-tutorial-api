import env from '#start/env'

export interface SearchResult {
  id: number
  title: string
  type: string
  image: string | null
  year: number | null
  synopsis: string | null
  status: string | null
}

export interface RelatedSeries {
  id: number
  title: string
  relation: string
  type: 'manga' | 'anime' | 'other'
}

export interface TimelineEntry {
  id: number
  title: string
  type: string
  status: string | null
  volumes: number | null
  chapters: number | null
  startDate: string | null
  endDate: string | null
  year: number | null
  image: string | null
  synopsis: string | null
  url: string | null
  relations: { type: 'main' | 'related'; relation: string }[]
}

export interface SeriesTimeline {
  root: SearchResult
  entries: TimelineEntry[]
}

interface JikanImageSet {
  jpg?: { image_url?: string; large_image_url?: string }
  webp?: { image_url?: string; large_image_url?: string }
}

interface JikanRelationEntry {
  mal_id: number
  type: string
  name: string
  url?: string
}

interface JikanRelationGroup {
  relation: string
  entry: JikanRelationEntry[]
}

interface JikanManga {
  mal_id: number
  url?: string
  title: string
  title_english?: string | null
  type?: string | null
  status?: string | null
  volumes?: number | null
  chapters?: number | null
  synopsis?: string | null
  images?: JikanImageSet
  published?: {
    from?: string | null
    to?: string | null
    prop?: { from?: { year?: number | null } }
  }
  relations?: JikanRelationGroup[]
}

interface EligibleRelation {
  relation: string
  entry: JikanRelationEntry
}

const DEFAULT_BASE_URL = 'https://api.jikan.moe/v4'
const CACHE_TTL_MS = 30 * 60 * 1000

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

/**
 * Thin wrapper around the public Jikan API (https://docs.api.jikan.moe).
 * Jikan exposes the MyAnimeList catalogue and is rate-limited but free,
 * which is enough to power the search + chronology features.
 */
export default class JikanService {
  private readonly baseUrl: string
  private readonly cache = new Map<string, CacheEntry<unknown>>()

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl ?? env.get('JIKAN_API_BASE_URL') ?? DEFAULT_BASE_URL).replace(/\/$/, '')
  }

  async search(query: string, limit = 12): Promise<SearchResult[]> {
    const trimmed = query.trim()
    if (!trimmed) return []

    const url = new URL(`${this.baseUrl}/manga`)
    url.searchParams.set('q', trimmed)
    url.searchParams.set('limit', String(limit))
    url.searchParams.set('order_by', 'popularity')
    url.searchParams.set('sort', 'asc')

    const data = await this.fetchJson<{ data: JikanManga[] }>(url)
    const seen = new Set<number>()
    return data.data
      .filter((entry) => {
        if (seen.has(entry.mal_id)) return false
        seen.add(entry.mal_id)
        return true
      })
      .map((entry) => this.toSearchResult(entry))
  }

  async getById(id: number): Promise<JikanManga> {
    const url = new URL(`${this.baseUrl}/manga/${id}/full`)
    const payload = await this.fetchJson<{ data: JikanManga }>(url)
    return payload.data
  }

  /**
   * Build a chronological timeline for a given series id by following its
   * MyAnimeList relations (prequels, sequels, side stories, ...) and sorting
   * the resulting nodes by their first publication date.
   */
  async getTimeline(id: number): Promise<SeriesTimeline> {
    const root = await this.getById(id)
    const visited = new Map<number, JikanManga>()
    visited.set(root.mal_id, root)

    let queue: { id: number; relation: string }[] = []
    for (const rel of this.eligibleRelations(root)) {
      queue.push({ id: rel.entry.mal_id, relation: rel.relation })
    }

    const fetched: { manga: JikanManga; relation: string }[] = []
    const BATCH_SIZE = 3

    while (queue.length > 0) {
      const batch = queue.splice(0, BATCH_SIZE).filter((item) => !visited.has(item.id))
      if (batch.length === 0) continue

      const results = await Promise.allSettled(
        batch.map(async (item) => {
          const detailed = await this.getById(item.id)
          return { manga: detailed, relation: item.relation }
        })
      )

      for (const result of results) {
        if (result.status !== 'fulfilled') continue
        const { manga, relation } = result.value
        if (visited.has(manga.mal_id)) continue
        visited.set(manga.mal_id, manga)
        fetched.push({ manga, relation })

        for (const rel of this.eligibleRelations(manga)) {
          if (!visited.has(rel.entry.mal_id)) {
            queue.push({ id: rel.entry.mal_id, relation: rel.relation })
          }
        }
      }
    }

    const entries: TimelineEntry[] = [
      this.toTimelineEntry(root, [{ type: 'main', relation: 'Œuvre principale' }]),
      ...fetched.map(({ manga, relation }) =>
        this.toTimelineEntry(manga, [{ type: 'related', relation }])
      ),
    ]

    entries.sort((a, b) => this.compareTimelineEntries(a, b))

    return {
      root: this.toSearchResult(root),
      entries,
    }
  }

  private eligibleRelations(node: JikanManga): EligibleRelation[] {
    if (!node.relations) return []
    const allowedRelations = new Set([
      'Prequel',
      'Sequel',
      'Side Story',
      'Side story',
      'Parent Story',
      'Parent story',
      'Spin-Off',
      'Spin-off',
      'Alternative Version',
      'Alternative version',
      'Alternative Setting',
      'Alternative setting',
      'Other',
    ])

    const relations: EligibleRelation[] = []
    for (const group of node.relations) {
      if (!allowedRelations.has(group.relation)) continue
      for (const entry of group.entry) {
        if (entry.type !== 'manga') continue
        relations.push({ relation: group.relation, entry })
      }
    }
    return relations
  }

  private toSearchResult(entry: JikanManga): SearchResult {
    return {
      id: entry.mal_id,
      title: entry.title_english || entry.title,
      type: entry.type ?? 'Manga',
      image:
        entry.images?.webp?.large_image_url ??
        entry.images?.webp?.image_url ??
        entry.images?.jpg?.large_image_url ??
        entry.images?.jpg?.image_url ??
        null,
      year: entry.published?.prop?.from?.year ?? null,
      synopsis: entry.synopsis ?? null,
      status: entry.status ?? null,
    }
  }

  private toTimelineEntry(
    entry: JikanManga,
    relations: { type: 'main' | 'related'; relation: string }[]
  ): TimelineEntry {
    return {
      id: entry.mal_id,
      title: entry.title_english || entry.title,
      type: entry.type ?? 'Manga',
      status: entry.status ?? null,
      volumes: entry.volumes ?? null,
      chapters: entry.chapters ?? null,
      startDate: entry.published?.from ?? null,
      endDate: entry.published?.to ?? null,
      year: entry.published?.prop?.from?.year ?? null,
      image:
        entry.images?.webp?.large_image_url ??
        entry.images?.webp?.image_url ??
        entry.images?.jpg?.large_image_url ??
        entry.images?.jpg?.image_url ??
        null,
      synopsis: entry.synopsis ?? null,
      url: entry.url ?? null,
      relations,
    }
  }

  private compareTimelineEntries(a: TimelineEntry, b: TimelineEntry): number {
    const ta = a.startDate ? Date.parse(a.startDate) : Number.POSITIVE_INFINITY
    const tb = b.startDate ? Date.parse(b.startDate) : Number.POSITIVE_INFINITY
    if (ta !== tb) return ta - tb
    return a.title.localeCompare(b.title)
  }

  private async fetchJson<T>(url: URL): Promise<T> {
    const cacheKey = url.toString()
    const cached = this.cache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T
    }

    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      throw new Error(`Jikan request failed (${response.status} ${response.statusText})`)
    }
    const data = (await response.json()) as T
    this.cache.set(cacheKey, { data, expiresAt: Date.now() + CACHE_TTL_MS })
    return data
  }
}
