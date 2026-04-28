import { Head, Link } from '@inertiajs/react'
import { useQuery } from '@tanstack/react-query'
import Layout from '../components/layout'

type Source = 'manga' | 'comics'

interface TimelineEntry {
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

interface RootSeries {
  id: number
  title: string
  type: string
  image: string | null
  year: number | null
  synopsis: string | null
  status: string | null
}

interface SeriesTimeline {
  root: RootSeries
  entries: TimelineEntry[]
}

interface Props {
  id: number
  source: Source
  timeline: SeriesTimeline | null
  error: string | null
}

async function fetchTimeline(id: number, source: Source): Promise<SeriesTimeline> {
  const res = await fetch(`/api/series/${id}/timeline?source=${source}`)
  if (!res.ok) throw new Error('Impossible de charger la chronologie.')
  const data = await res.json()
  return data.timeline
}

function formatDate(value: string | null): string | null {
  if (!value) return null
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('fr-FR', {
    year: 'numeric',
    month: 'long',
  })
}

export default function TimelinePage({ id, source, timeline: initialTimeline, error: serverError }: Props) {
  const { data: timeline, isLoading, error } = useQuery({
    queryKey: ['timeline', id, source],
    queryFn: () => fetchTimeline(id, source),
    initialData: initialTimeline ?? undefined,
    initialDataUpdatedAt: initialTimeline ? Date.now() : undefined,
  })

  const displayError = error ? (error as Error).message : serverError

  if (isLoading) {
    return (
      <Layout>
        <Head title="Chargement..." />
        <Link href="/" className="text-sm">
          ← Nouvelle recherche
        </Link>
        <div className="mt-8 flex items-center gap-3 text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          Construction de la chronologie...
        </div>
      </Layout>
    )
  }

  if (displayError || !timeline) {
    return (
      <Layout>
        <Head title="Chronologie indisponible" />
        <Link href="/" className="text-sm">
          ← Retour a la recherche
        </Link>
        <div className="card mt-4 border-red-500/50 bg-red-500/10 text-red-200">
          {displayError ?? 'Impossible de charger la chronologie.'}
        </div>
      </Layout>
    )
  }

  const { root, entries } = timeline
  const externalLabel = source === 'comics' ? 'Metron' : 'MyAnimeList'

  return (
    <Layout>
      <Head title={root.title} />

      <Link href="/" className="text-sm">
        ← Nouvelle recherche
      </Link>

      <header className="mt-4 flex flex-col gap-6 sm:flex-row">
        {root.image && (
          <img
            src={root.image}
            alt=""
            className="h-56 w-40 flex-shrink-0 rounded-lg object-cover shadow-lg"
          />
        )}
        <div>
          <p className="text-xs uppercase tracking-wide text-violet-300">
            {root.type}
            {root.year ? ` • ${root.year}` : ''}
          </p>
          <h1 className="mt-1 text-3xl font-bold text-white">{root.title}</h1>
          {root.status && (
            <p className="mt-1 text-sm text-slate-400">Statut : {root.status}</p>
          )}
          {root.synopsis && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300">
              {root.synopsis}
            </p>
          )}
        </div>
      </header>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Chronologie ({entries.length} entree{entries.length > 1 ? 's' : ''})
        </h2>

        <ol className="relative space-y-6 pl-12">
          <span className="timeline-line" aria-hidden />
          {entries.map((entry, index) => (
            <li key={entry.id} className="relative">
              <span
                className={`absolute -left-8 top-3 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  entry.relations[0]?.type === 'main'
                    ? 'bg-violet-500 text-white'
                    : 'bg-slate-800 text-violet-200'
                }`}
              >
                {index + 1}
              </span>
              <article className="card">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-white">{entry.title}</h3>
                  <p className="text-sm text-slate-400">
                    {formatDate(entry.startDate) ?? 'Date inconnue'}
                    {entry.endDate ? ` — ${formatDate(entry.endDate)}` : ''}
                  </p>
                </div>

                <p className="mt-1 flex flex-wrap gap-2 text-xs">
                  <span className="rounded bg-slate-800 px-2 py-0.5 uppercase tracking-wide text-violet-200">
                    {entry.type}
                  </span>
                  {entry.relations.map((rel, idx) => (
                    <span
                      key={`${entry.id}-rel-${idx}`}
                      className={`rounded px-2 py-0.5 uppercase tracking-wide ${
                        rel.type === 'main'
                          ? 'bg-violet-500 text-white'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {rel.relation}
                    </span>
                  ))}
                  {entry.status && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {entry.status}
                    </span>
                  )}
                  {entry.volumes !== null && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {entry.volumes} tome{entry.volumes > 1 ? 's' : ''}
                    </span>
                  )}
                  {entry.chapters !== null && (
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {entry.chapters} chapitre{entry.chapters > 1 ? 's' : ''}
                    </span>
                  )}
                </p>

                {entry.synopsis && (
                  <p className="mt-3 line-clamp-3 text-sm text-slate-400">
                    {entry.synopsis}
                  </p>
                )}

                <div className="mt-3 flex gap-3 text-sm">
                  <Link href={`/series/${entry.id}?source=${source}`} className="underline">
                    Voir la chronologie associee
                  </Link>
                  {entry.url && (
                    <a href={entry.url} target="_blank" rel="noreferrer" className="underline">
                      {externalLabel} ↗
                    </a>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ol>
      </section>
    </Layout>
  )
}
