import { Head, Link } from '@inertiajs/react'
import Layout from '../../components/layout'

export default function ServerError({ error }: { error?: { message?: string } }) {
  return (
    <Layout>
      <Head title="Erreur serveur" />
      <h1 className="text-3xl font-bold text-white">500</h1>
      <p className="mt-2 text-slate-400">
        Quelque chose s’est mal passé. Réessaie dans quelques instants.
      </p>
      {error?.message && (
        <pre className="mt-4 overflow-auto rounded bg-slate-900 p-4 text-xs text-red-300">
          {error.message}
        </pre>
      )}
      <Link href="/" className="mt-4 inline-block underline">
        Retour à l’accueil
      </Link>
    </Layout>
  )
}
