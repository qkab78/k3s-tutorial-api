/// <reference path="../../adonisrc.ts" />
/// <reference path="../../config/inertia.ts" />

import '../css/app.css'
import { hydrateRoot, createRoot } from 'react-dom/client'
import { createInertiaApp } from '@inertiajs/react'
import { resolvePageComponent } from '@adonisjs/inertia/helpers'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
})

const appName = 'Comics Timeline'

createInertiaApp({
  progress: { color: '#7c3aed' },
  title: (title) => (title ? `${title} • ${appName}` : appName),
  resolve: (name) =>
    resolvePageComponent(
      `../pages/${name}.tsx`,
      import.meta.glob('../pages/**/*.tsx')
    ),
  setup({ el, App, props }) {
    const wrapped = (
      <QueryClientProvider client={queryClient}>
        <App {...props} />
      </QueryClientProvider>
    )
    if (import.meta.env.SSR) {
      hydrateRoot(el, wrapped)
    } else {
      createRoot(el).render(wrapped)
    }
  },
})
