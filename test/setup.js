import { testDatabase } from '../src/d1-test.js'
import { testApp } from '../src/test.js'
import { app } from './app/index.js'

export const setup = async () =>
  testApp(app, { db: await testDatabase({ migrationsFolder: 'test/app/drizzle' }) })
