import { DatabaseSync } from 'node:sqlite';
/**
 * In-memory SQLite (node:sqlite) with your migrations applied. Stands in for D1 in tests.
 *
 * @template {import('drizzle-orm').AnyRelations} [R=import('drizzle-orm').EmptyRelations]
 * @param {{ migrationsFolder?: string, relations?: R }} [options]
 *   Pass the same `relations` as the app's adapter.
 */
export declare function testDatabase<R extends import('drizzle-orm').AnyRelations = import('drizzle-orm').EmptyRelations>({ migrationsFolder, relations }?: {
    migrationsFolder?: string;
    relations?: R;
}): Promise<import("drizzle-orm/node-sqlite").NodeSQLiteDatabase<R> & {
    $client: DatabaseSync;
}>;
