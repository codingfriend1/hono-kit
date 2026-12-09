import { DatabaseSync } from 'node:sqlite';
/**
 * In-memory SQLite (node:sqlite) with your migrations applied. Stands in for D1 in tests.
 *
 * @param {{ migrationsFolder?: string }} [options]
 */
export declare function testDatabase({ migrationsFolder }?: {
    migrationsFolder?: string;
}): Promise<import("drizzle-orm/node-sqlite").NodeSQLiteDatabase<import("drizzle-orm").EmptyRelations> & {
    $client: DatabaseSync;
}>;
