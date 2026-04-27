import { defineConfig } from '@adonisjs/vite'

const viteBackendConfig = defineConfig({
  /**
   * Path to a folder containing the manifest produced by Vite during
   * the build process.
   */
  buildDirectory: 'public/assets',

  manifestFile: 'public/assets/.vite/manifest.json',
})

export default viteBackendConfig
