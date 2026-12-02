import { createDb } from '../client';
import { applyMigrations } from '../migrate';

const { db, close } = createDb();
await applyMigrations(db);
await close();
console.log('Migrations applied.');
