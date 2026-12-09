import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './test/pg/app.js',
  out: './test/pg/drizzle',
})
