/**
 * Shared test database for server tests.
 *
 * Import { testDb } from this file. Each test runs inside a transaction that
 * is rolled back afterwards, so tests can freely insert data on top of the
 * canonical seed (see @lms/db seedData) without affecting each other.
 */
import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { connectTestDb, type DbClient, type TestDbConnection } from '@lms/db';

let conn: TestDbConnection;

export let testDb: DbClient;

beforeAll(async () => {
  conn = await connectTestDb();
  testDb = conn.db;
});

afterAll(async () => {
  await conn.close();
});

beforeEach(async () => {
  await conn.begin();
});

afterEach(async () => {
  await conn.rollback();
});
