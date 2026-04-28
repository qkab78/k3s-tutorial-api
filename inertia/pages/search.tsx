import { Head, Link, router } from '@inertiajs/react'
import { useState, useRef, type FormEvent } from 'react'
import Layout from '../components/layout'

type Source = 'manga' | 'comics'

interface SearchResult {
  id: number
  title: string
  type: string
  image: string | null
  year: number | null
  synopsis: string | null
  status: string | null
}

interface Props {
  query: string
  source: Source
  results: SearchResult[]
  error: string | null
}

export default function SearchPage({ query, source, results, error }: Props) {
  const [value, setValue] = useState(query)
  const warmed = useRef(new Set<number>())

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    router.get('/search', { q: value.trim(), source })
  }

  function warmCache(id: number) {
    if (warmed.current.has(id)) return
    warmed.current.add(id)
    fetch(`/series/${id}?source=${source}`, {
      headers: { 'X-Inertia': 'true', 'X-Inertia-Version': '' },
    }).catch(() => {})
  }

  return (
    <Layout>
      <Head title={query ? `Resultats pour "${query}"` : 'Recherche'} />

      <form onSubmit={onSubmit} className="mb-8 flex gap-2">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          type="search"
          placeholder="Cherche une oeuvre..."
          className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-4 py-2 text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
        />
        <button type="submit" className="btn-primary">
          Rechercher
        </button>
      </form>

      {error && (
        <div className="mb-6 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {!query && (
        <p className="text-slate-400">
          Saisis le nom d'un comics ou d'un manga pour demarrer.
        </p>
      )}

      {query && results.length === 0 && !error && (
        <p className="text-slate-400">
          Aucun resultat pour <span className="text-white">{query}</span>.
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {results.map((entry) => (
          <li key={entry.id}>
            <Link
              href={`/series/${entry.id}?source=${source}`}
              onMouseEnter={() => warmCache(entry.id)}
              className="card flex gap-4 transition hover:border-violet-500/60 hover:bg-slate-900"
            >
              {entry.image ? (
                <img
                  src={entry.image}
                  alt=""
                  loading="lazy"
                  className="h-32 w-24 flex-shrink-0 rounded-md object-cover"
                />
              ) : (
                <div className="h-32 w-24 flex-shrink-0 rounded-md bg-slate-800" />
              )}
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{entry.title}</p>
                <p className="text-xs uppercase tracking-wide text-violet-300">
                  {entry.type}
                  {entry.year ? ` • ${entry.year}` : ''}
                </p>
                {entry.status && (
                  <p className="mt-1 text-xs text-slate-400">{entry.status}</p>
                )}
                {entry.synopsis && (
                  <p className="mt-2 line-clamp-3 text-sm text-slate-400">
                    {entry.synopsis}
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Layout>
  )
}
