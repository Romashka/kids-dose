import assert from 'node:assert/strict';
import test from 'node:test';
import { substances } from '../site/dose.mjs';
import { hasShortInterval, hour, intakesInLastDay, lastIntake, nextIntakeTime, totalMg } from '../site/intake.mjs';

const now = Date.parse('2026-12-17T12:00:00Z');
const entry = (substance, time, mg = 100) => ({ substance, time, mg });

test('finds the latest logged dose for a substance at or before now', () => {
  const last = entry('ibuprofen', now - hour);
  const entries = [last, entry('paracetamol', now), entry('ibuprofen', now - 2 * hour), entry('ibuprofen', now + hour)];
  assert.equal(lastIntake(entries, 'ibuprofen', now), last);
  assert.equal(lastIntake([], 'ibuprofen', now), null);
});

test('adds each default interval and supports fractional hours', () => {
  assert.equal(nextIntakeTime(now, substances.ibuprofen.intervalHours), now + 6 * hour);
  assert.equal(nextIntakeTime(now, substances.paracetamol.intervalHours), now + 4 * hour);
  assert.equal(nextIntakeTime(now, 1.5), now + 90 * 60_000);
});

test('warns just before the interval ends, including for a late entry before an existing dose', () => {
  const entries = [entry('ibuprofen', now), entry('paracetamol', now + 6 * hour)];
  assert.equal(hasShortInterval(entries, 'ibuprofen', now + 6 * hour - 1, 6), true);
  assert.equal(hasShortInterval(entries, 'ibuprofen', now + 6 * hour, 6), false);
  assert.equal(hasShortInterval(entries, 'ibuprofen', now - 6 * hour + 1, 6), true);
  assert.equal(hasShortInterval(entries, 'ibuprofen', now - 6 * hour, 6), false);
  assert.equal(hasShortInterval(entries, 'ibuprofen', now, 6), true);
});

test('sums only matching doses within the rolling 24-hour window', () => {
  const entries = [
    entry('ibuprofen', now - 24 * hour),
    entry('ibuprofen', now - 24 * hour + 1, 80),
    entry('ibuprofen', now, 120),
    entry('ibuprofen', now + 1),
    entry('paracetamol', now - hour, 35),
  ];
  const recent = intakesInLastDay(entries, now);
  assert.equal(recent.length, 3);
  assert.equal(totalMg(recent, 'ibuprofen'), 200);
  assert.equal(totalMg(recent, 'paracetamol'), 35);
  assert.equal(totalMg([], 'paracetamol'), 0);
});
