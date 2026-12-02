/**
 * CI gate: three simultaneous thresholds.
 *  1. Coverage — read as a TREND: the gate fails only if line coverage drops
 *     below the recorded baseline minus the allowed slack (see README:
 *     the absolute number is not a goal, the dynamics are what matters).
 *  2. Mutation score — a floor.
 *  3. Quarantined/flaky tests — a ceiling on their share.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CONFIG = {
  coverageBaselineFile: 'reports/coverage-baseline.json',
  coverageSummary: 'packages/server/coverage/coverage-summary.json',
  coverageSlackPct: 1,
  mutationReport: 'packages/server/reports/mutation/mutation.json',
  minMutationScore: 50,
  quarantineFile: 'reports/quarantine.json',
  maxQuarantineShare: 0.05,
};

let failed = false;
const notes = [];

function fail(message) {
  failed = true;
  notes.push(`FAIL  ${message}`);
}
function pass(message) {
  notes.push(`ok    ${message}`);
}
function skip(message) {
  notes.push(`skip  ${message}`);
}

// 1. Coverage trend.
const summaryPath = path.join(root, CONFIG.coverageSummary);
if (fs.existsSync(summaryPath)) {
  const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const lines = summary.total.lines.pct;
  const baselinePath = path.join(root, CONFIG.coverageBaselineFile);
  if (fs.existsSync(baselinePath)) {
    const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8')).lines;
    if (lines < baseline - CONFIG.coverageSlackPct) {
      fail(`coverage dropped: ${lines}% < baseline ${baseline}% - ${CONFIG.coverageSlackPct}%`);
    } else {
      pass(`coverage trend: ${lines}% (baseline ${baseline}%)`);
    }
  } else {
    fs.mkdirSync(path.dirname(baselinePath), { recursive: true });
    fs.writeFileSync(baselinePath, JSON.stringify({ lines }, null, 2));
    pass(`coverage baseline recorded: ${lines}%`);
  }
} else {
  skip('coverage summary not found — run `npm run test:coverage` first');
}

// 2. Mutation score.
const mutationPath = path.join(root, CONFIG.mutationReport);
if (fs.existsSync(mutationPath)) {
  const report = JSON.parse(fs.readFileSync(mutationPath, 'utf8'));
  const files = Object.values(report.files ?? {});
  let killed = 0;
  let total = 0;
  for (const file of files) {
    for (const mutant of file.mutants ?? []) {
      if (mutant.status === 'Ignored') continue;
      total += 1;
      if (mutant.status === 'Killed' || mutant.status === 'Timeout') killed += 1;
    }
  }
  const score = total > 0 ? (killed / total) * 100 : 0;
  if (score < CONFIG.minMutationScore) {
    fail(`mutation score ${score.toFixed(1)}% < ${CONFIG.minMutationScore}%`);
  } else {
    pass(`mutation score ${score.toFixed(1)}%`);
  }
} else {
  skip('mutation report not found — run `npm run test:mutation` first');
}

// 3. Quarantine share.
const quarantinePath = path.join(root, CONFIG.quarantineFile);
if (fs.existsSync(quarantinePath)) {
  const q = JSON.parse(fs.readFileSync(quarantinePath, 'utf8'));
  const share = q.totalTests > 0 ? q.quarantined.length / q.totalTests : 0;
  if (share > CONFIG.maxQuarantineShare) {
    fail(`quarantined share ${(share * 100).toFixed(1)}% > ${CONFIG.maxQuarantineShare * 100}%`);
  } else {
    pass(`quarantined tests: ${q.quarantined.length}/${q.totalTests}`);
  }
} else {
  pass('quarantine list empty (no reports/quarantine.json)');
}

console.log(notes.join('\n'));
process.exit(failed ? 1 : 0);
