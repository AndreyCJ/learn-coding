import { setupGlobalTestDb } from '../testHarness';

export default async function globalSetup() {
  return setupGlobalTestDb();
}
