import { defineConfig } from '@adonisjs/inertia'
import type { InferSharedProps } from '@adonisjs/inertia/types'

const inertiaConfig = defineConfig({
  /**
   * Path to the Edge view that will be used as the root view for Inertia
   * responses.
   */
  rootView: 'inertia_layout',

  /**
   * Data that should be shared with all rendered pages.
   */
  sharedData: {
    flash: (ctx) => ctx.session?.flashMessages.all(),
  },

  /**
   * Server-side rendering options. SSR is disabled by default to keep the
   * setup minimal; flip `enabled` to true once you want to render on the
   * server.
   */
  ssr: {
    enabled: false,
    entrypoint: 'inertia/app/ssr.tsx',
  },
})

export default inertiaConfig

declare module '@adonisjs/inertia/types' {
  export interface SharedProps extends InferSharedProps<typeof inertiaConfig> {}
}
