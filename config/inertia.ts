import { defineConfig } from '@adonisjs/inertia'

const inertiaConfig = defineConfig({
  rootView: 'inertia_layout',
  ssr: {
    enabled: false,
    entrypoint: 'inertia/app/ssr.tsx',
  },
})

export default inertiaConfig

declare module '@adonisjs/inertia/types' {
  interface InertiaPages {
    'home': Record<string, any>
    'search': Record<string, any>
    'timeline': Record<string, any>
    'errors/not_found': Record<string, any>
    'errors/server_error': Record<string, any>
  }
}
