import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertEnrollment } from './insertEnrollment';

type Certificate = typeof tables.certificates.$inferInsert;

export async function insertCertificate(
  db: DbClient,
  overrides: Partial<Certificate> = {},
): Promise<Certificate> {
  let enrollmentId = overrides.enrollmentId;
  if (!enrollmentId) {
    const enrollment = await insertEnrollment(db);
    enrollmentId = enrollment.id!;
  }
  const row: Certificate = {
    id: makeId('certificate'),
    issuedAt: new Date(),
    templateId: 'v1',
    ...overrides,
    enrollmentId,
  };
  await db.insert(tables.certificates).values(row);
  return row;
}
