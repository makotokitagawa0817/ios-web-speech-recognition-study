import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { remainingWaitMs } from './wait.mjs';

// These two small CSVs contain no quoted fields or embedded commas.
function rows(name) {
  const [header, ...lines] = readFileSync(new URL(name, import.meta.url), 'utf8').trim().split(/\r?\n/);
  const keys = header.split(',');
  return lines.map(line => {
    const values = line.split(',');
    assert.equal(values.length, keys.length);
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]));
  });
}

const groups = rows('exploratory-groups.csv');
assert.equal(groups.length, 4);
assert.equal(groups.reduce((n, row) => n + Number(row.pairs), 0), 29);
assert.equal(groups.reduce((n, row) => n + Number(row.with_final_result), 0), 17);

const runs = rows('manual-restarts.csv');
assert.equal(runs.length, 10);
for (const [index, row] of runs.entries()) {
  assert.equal(Number(row.run), 1 + Math.floor(index / 2));
  assert.equal(Number(row.from_session), 1 + index % 2);
  assert.equal(Number(row.to_session), 2 + index % 2);
  assert.equal(row.final_result_received, 'true');
  const duration = Math.round(Number(row.previous_duration_s) * 1000);
  const gap = Math.round(Number(row.restart_gap_s) * 1000);
  const delay = Number(row.button_delay_s) * 1000;
  assert.ok(gap >= delay);
  // Synthetic end timestamp for arithmetic only. No end latency was inferred.
  const end = duration + 100;
  assert.equal(remainingWaitMs(0, duration, end, end), delay);
  assert.equal(remainingWaitMs(0, duration, end, end + delay - 1), 1);
  assert.equal(remainingWaitMs(0, duration, end, end + gap), 0);
}

for (const [delay, durations, gaps] of [
  [5, [24.183, 24.829], [5.761, 8.128]],
  [45, [8.814, 11.628], [46.030, 47.057]]
]) {
  const group = runs.filter(row => Number(row.button_delay_s) === delay);
  assert.equal(group.length, 5);
  const range = key => {
    const values = group.map(row => Number(row[key]));
    return [Math.min(...values), Math.max(...values)];
  };
  assert.deepEqual(range('previous_duration_s'), durations);
  assert.deepEqual(range('restart_gap_s'), gaps);
}
const lastRun = runs.filter(row => row.run === '5');
const gapTotalMs = lastRun.reduce((n, row) => n + Math.round(Number(row.restart_gap_s) * 1000), 0);
assert.equal(gapTotalMs, 92098);
assert.equal(Math.round(100 * gapTotalMs / 120500), 76);

// Boundary tests of the application policy only.
assert.equal(remainingWaitMs(0, 19999, 21000, 21000), 45000);
assert.equal(remainingWaitMs(0, 20000, 21000, 21000), 5000);
console.log('OK: 17/29 exploratory pairs, 10/10 follow-up restarts, timing ranges and wait calculations.');
