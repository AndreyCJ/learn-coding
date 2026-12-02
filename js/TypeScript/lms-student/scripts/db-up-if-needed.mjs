import { execSync, spawnSync } from 'node:child_process';

if (process.env.DB_MODE === 'sqlite') {
  console.log('DB_MODE=sqlite — Docker is not required, skipping compose.');
  process.exit(0);
}

function isPostgresUp() {
  const result = spawnSync('docker', [
    'compose',
    'ps',
    '--status',
    'running',
    '--services',
  ]);
  return result.status === 0 && result.stdout.toString().includes('postgres');
}

if (!isPostgresUp()) {
  console.log('Starting dev Postgres via docker compose…');
  execSync('docker compose up -d --wait', { stdio: 'inherit' });
} else {
  console.log('Dev Postgres is already running.');
}
