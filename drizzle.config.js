import { defineConfig } from 'drizzle-kit'

// Generates the migrations used by the test app.
export default defineConfig({
  dialect: 'sqlite',
  schema: './test/app/schema.js',
  out: './test/app/drizzle',
})
