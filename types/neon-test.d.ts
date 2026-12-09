import { PGlite } from '@electric-sql/pglite';
/**
 * In-memory Postgres (PGlite) with your migrations applied. Stands in for Neon in tests.
 *
 * @param {{ migrationsFolder?: string }} [options]
 */
export declare function testDatabase({ migrationsFolder }?: {
    migrationsFolder?: string;
}): Promise<import("drizzle-orm/pglite").PgliteDatabase<import("drizzle-orm").EmptyRelations> & {
    $client: PGlite;
}>;
