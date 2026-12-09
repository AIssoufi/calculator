import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/** The migrations of the database, in the order Wrangler applies them. */
export const MIGRATION_PATHS = ['0001_accounts.sql', '0002_history.sql', '0003_settings.sql'].map(
  name => join(import.meta.dirname, '../../migrations', name)
);

/** A row of the database, by column. */
export type DatabaseRow = Record<string, unknown>;

/** Parameters of {@link readColumns} and {@link readRows}. */
export interface ReadTableParams {
  /** The database. */
  database: DatabaseSync;
  /** The name of the table. */
  table: string;
}

/**
 * Creates an empty database in memory with the tables of the migrations, which enforces the
 * foreign keys as D1 does.
 */
export const createTestDatabase = () => {
  const database = new DatabaseSync(':memory:');

  database.exec('PRAGMA foreign_keys = ON;');

  for (const migrationPath of MIGRATION_PATHS) {
    database.exec(readFileSync(migrationPath, 'utf8'));
  }

  return database;
};

/** The names of the columns of a table. */
export const readColumns = ({ database, table }: ReadTableParams) =>
  database
    .prepare('SELECT name FROM pragma_table_info(?)')
    .all(table)
    .map(row => String(row.name));

/** Every row of a table. */
export const readRows = ({ database, table }: ReadTableParams): DatabaseRow[] =>
  database.prepare(`SELECT * FROM "${table}"`).all();
