const SCALAR_VERSION = '1.87.1'

/**
 * HTML for the API reference (Scalar), loading each OpenAPI document as a source.
 *
 * @param {{ title: string, url: string }[]} sources
 */
export const docsPage = (sources) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Reference</title>
  </head>
  <body>
    <div id="app"></div>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference@${SCALAR_VERSION}"></script>
    <script>Scalar.createApiReference('#app', { sources: ${JSON.stringify(sources)} })</script>
  </body>
</html>`
