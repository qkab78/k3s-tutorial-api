import { assert } from '@japa/assert'
import app from '@adonisjs/core/services/app'
import type { Config } from '@japa/runner/types'
import { pluginAdonisJS } from '@japa/plugin-adonisjs'

/**
 * This file is imported by the "bin/test.ts" file and bootstraps Japa with
 * the desired plugins.
 */
export const plugins: Config['plugins'] = [assert(), pluginAdonisJS(app)]
export const reporters: Config['reporters'] = { activated: ['spec'] }
export const runnerHooks: Required<Pick<Config, 'setup' | 'teardown'>> = {
  setup: [],
  teardown: [],
}
export const configureSuite: Config['configureSuite'] = (suite) => {
  if (['unit', 'functional'].includes(suite.name)) {
    return suite.setup(() => {})
  }
}
