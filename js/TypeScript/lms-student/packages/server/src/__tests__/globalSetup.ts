import { setupGlobalTestDb } from '@lms/db';

export default async function globalSetup() {
  return setupGlobalTestDb();
}
