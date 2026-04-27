import { HttpContext } from '@adonisjs/core/http'
import { NextFn } from '@adonisjs/core/types/http'

/**
 * The container bindings middleware binds classes to their request specific
 * value using the resolver. This makes it possible to receive instances of
 * scoped services like the logger inside controllers and other classes
 * with type-safety.
 */
export default class ContainerBindingsMiddleware {
  handle(ctx: HttpContext, next: NextFn) {
    ctx.containerResolver.bindValue(HttpContext, ctx)
    ctx.containerResolver.bindValue('logger' as any, ctx.logger)
    return next()
  }
}
