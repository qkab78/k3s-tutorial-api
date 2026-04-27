import { Head, Link } from '@inertiajs/react'
import Layout from '../../components/layout'

export default function NotFound() {
  return (
    <Layout>
      <Head title="Page introuvable" />
      <h1 className="text-3xl font-bold text-white">404</h1>
      <p className="mt-2 text-slate-400">La page que tu cherches n’existe pas.</p>
      <Link href="/" className="mt-4 inline-block underline">
        Retour à l’accueil
      </Link>
    </Layout>
  )
}
