import { createDb } from '../client';
import { applyMigrations } from '../migrate';
import { seedDemoData } from '../seedData';

// Optional offset (in days) applied to "now" — used by the validation
// protocol to simulate running the seed on a different day.
const offsetDays = Number(process.env.SEED_NOW_OFFSET_DAYS ?? 0);
const now = new Date(Date.now() + offsetDays * 24 * 3600 * 1000);

const { db, close } = createDb();
await applyMigrations(db);
await seedDemoData(db, now);
await close();
console.log(
  `Seed complete (now = ${now.toISOString()}${offsetDays ? `, offset ${offsetDays}d` : ''}).`,
);
