import app from '@adonisjs/core/services/app'
import { HttpContext, ExceptionHandler } from '@adonisjs/core/http'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors with
   * pretty-printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * Status pages allow you to render Edge templates for specific status
   * codes. We use them to render Inertia pages for common error codes.
   */
  protected renderStatusPages = app.inProduction

  protected statusPages = {
    '404': (error: unknown, { inertia }: HttpContext) =>
      inertia.render('errors/not_found', { error } as Record<string, unknown>),
    '500..599': (error: unknown, { inertia }: HttpContext) =>
      inertia.render('errors/server_error', { error } as Record<string, unknown>),
  }

  /**
   * The method is used for handling errors and returning the response
   * back to the client.
   */
  async handle(error: unknown, ctx: HttpContext) {
    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the third party error monitoring service.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
