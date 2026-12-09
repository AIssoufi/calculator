import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

/**
 * The part of D1 that the history uses (`prepare`, `bind`, `all`, `first`, `run` and `batch`), over
 * a `node:sqlite` database, for the tests of the Worker, which run in Node.js where D1 does not
 * exist. A batch runs its statements in one transaction, as D1 does, and rolls them all back when
 * one fails.
 */

/** A statement of the fake D1, with the values bound to it. */
class FakeStatement {
  /** The database. */
  private readonly database: DatabaseSync;

  /** The SQL of the statement. */
  private readonly sql: string;

  /** The values of its parameters, in order. */
  private readonly values: SQLInputValue[];

  /** Keeps the statement and its values. */
  constructor(database: DatabaseSync, sql: string, values: SQLInputValue[] = []) {
    this.database = database;
    this.sql = sql;
    this.values = values;
  }

  /** Gives the statement with its values, as D1 does. */
  bind(...values: SQLInputValue[]) {
    return new FakeStatement(this.database, this.sql, values);
  }

  /** Runs the statement and gives its rows, at once. */
  allNow() {
    return {
      results: this.database.prepare(this.sql).all(...this.values),
      success: true,
      meta: {}
    };
  }

  /** Runs the statement and gives its rows. */
  async all() {
    return this.allNow();
  }

  /** Runs the statement and gives its first row, or `null`. */
  async first() {
    return this.database.prepare(this.sql).get(...this.values) ?? null;
  }

  /** Runs the statement and gives the number of rows it changed. */
  async run() {
    const { changes } = this.database.prepare(this.sql).run(...this.values);

    return { results: [], success: true, meta: { changes: Number(changes) } };
  }
}

/**
 * Wraps a `node:sqlite` database in the part of D1 that the history uses.
 *
 * @param database - The database, with the tables of the migrations.
 * @returns The fake D1, typed as the binding of the Worker.
 */
export const createFakeD1 = (database: DatabaseSync): D1Database => {
  const fake = {
    prepare: (sql: string) => new FakeStatement(database, sql),
    batch: async (statements: FakeStatement[]) => {
      database.exec('BEGIN');

      try {
        const results = statements.map(statement => statement.allNow());

        database.exec('COMMIT');

        return results;
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    }
  };

  return fake as unknown as D1Database;
};
