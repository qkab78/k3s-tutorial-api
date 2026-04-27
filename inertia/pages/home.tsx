import { Head, router } from '@inertiajs/react'
import { useState, type FormEvent } from 'react'
import Layout from '../components/layout'

export default function HomePage() {
  const [query, setQuery] = useState('')

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    router.get('/search', { q: trimmed })
  }

  return (
    <Layout>
      <Head title="Recherche" />
      <section className="mx-auto max-w-2xl text-center">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-violet-300">
          Comics & Manga
        </p>
        <h1 className="mb-4 text-4xl font-bold text-white sm:text-5xl">
          Lis tes œuvres préférées dans le bon ordre.
        </h1>
        <p className="mb-8 text-slate-400">
          Cherche un comics ou un manga par son titre et obtiens la chronologie
          complète : prequels, sequels, spin-offs et autres histoires
          parallèles, classés par date de parution.
        </p>

        <form onSubmit={onSubmit} className="flex w-full gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Ex. One Piece, Berserk, Saga..."
            className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-4 py-3 text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-500/40"
          />
          <button type="submit" className="btn-primary">
            Rechercher
          </button>
        </form>

        <div className="mt-10 grid gap-4 text-left sm:grid-cols-3">
          <ExampleCard title="One Piece" hint="Une seule série, mais quel marathon" />
          <ExampleCard title="Berserk" hint="Inclut Berserk: The Prototype" />
          <ExampleCard title="Monster" hint="Naoki Urasawa" />
        </div>
      </section>
    </Layout>
  )
}

function ExampleCard({ title, hint }: { title: string; hint: string }) {
  return (
    <button
      onClick={() => router.get('/search', { q: title })}
      className="card text-left transition hover:border-violet-500/60 hover:bg-slate-900"
    >
      <p className="font-semibold text-white">{title}</p>
      <p className="mt-1 text-sm text-slate-400">{hint}</p>
    </button>
  )
}
