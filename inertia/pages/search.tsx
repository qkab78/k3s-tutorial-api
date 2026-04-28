import { Head, Link, router } from '@inertiajs/react'
import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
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

async function fetchSearch(query: string, source: Source): Promise<SearchResult[]> {
  const res = await fetch(`/api/series/search?q=${encodeURIComponent(query)}&source=${source}`)
  if (!res.ok) throw new Error('Erreur lors de la recherche')
  const data = await res.json()
  return data.results
}

export default function SearchPage({ query, source, results: initialResults, error: serverError }: Props) {
  const [value, setValue] = useState(query)

  const { data: results = [], isLoading, error } = useQuery({
    queryKey: ['search', query, source],
    queryFn: () => fetchSearch(query, source),
    initialData: initialResults.length > 0 ? initialResults : undefined,
    initialDataUpdatedAt: initialResults.length > 0 ? Date.now() : undefined,
    enabled: !!query,
  })

  const displayError = error ? (error as Error).message : serverError

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    router.get('/search', { q: value.trim(), source })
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

      {displayError && (
        <div className="mb-6 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-200">
          {displayError}
        </div>
      )}

      {isLoading && (
        <div className="flex items-center gap-2 text-slate-400">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          Recherche en cours...
        </div>
      )}

      {!query && !isLoading && (
        <p className="text-slate-400">
          Saisis le nom d'un comics ou d'un manga pour demarrer.
        </p>
      )}

      {query && results.length === 0 && !isLoading && !displayError && (
        <p className="text-slate-400">
          Aucun resultat pour <span className="text-white">{query}</span>.
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {results.map((entry) => (
          <li key={entry.id}>
            <Link
              href={`/series/${entry.id}?source=${source}`}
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
