/*
|--------------------------------------------------------------------------
| JavaScript entrypoint for running ace commands
|--------------------------------------------------------------------------
|
| DO NOT MODIFY THIS FILE AS IT WILL BE OVERRIDDEN DURING THE BUILD
| PROCESS.
|
| See https://docs.adonisjs.com/guides/typescript-build-process#creating-production-build
|
| Since, we cannot run TypeScript source code using "node" binary, we need
| a JavaScript file to run ace commands.
|
| This file registers the "ts-node/esm" hook with the Node.js module system
| and then imports the "bin/console.js" file.
|
*/

/**
 * Register the TypeScript loader so that we can run `.ts` files directly
 * via `node ace ...`. In production builds the source is already
 * transpiled, so this hook is a no-op there.
 */
try {
  await import('ts-node-maintained/register/esm')
} catch {
  /* ts-node not installed in production builds */
}

await import('./bin/console.js')

