import { Link } from '@inertiajs/react'
import type { PropsWithChildren } from 'react'

export default function Layout({ children }: PropsWithChildren) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-semibold text-white hover:text-white"
          >
            <span className="rounded bg-violet-500 px-2 py-1 text-xs font-bold uppercase tracking-wider text-white">
              CT
            </span>
            Comics Timeline
          </Link>
          <nav className="text-sm text-slate-400">
            <Link href="/" className="hover:text-white">
              Recherche
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 py-8 text-xs text-slate-500">
        Données fournies par l’API publique{' '}
        <a
          href="https://docs.api.jikan.moe"
          target="_blank"
          rel="noreferrer"
          className="underline"
        >
          Jikan
        </a>
        . Comics Timeline est un projet de démonstration AdonisJS + Inertia +
        React.
      </footer>
    </div>
  )
}
