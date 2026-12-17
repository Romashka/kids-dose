import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, decimal, substances } from '../site/dose.mjs';

test('12 kg and Ibufen 40 mg/ml give 120 mg and 3 ml', () => {
  assert.deepEqual(calculate(12, substances.ibuprofen.mgPerKg, 40), {
    mg: 120, ml: 3, exactMl: 3,
  });
});

test('paracetamol defaults to 15 mg/kg', () => {
  assert.deepEqual(calculate(12, substances.paracetamol.mgPerKg, 24), {
    mg: 180, ml: 7.5, exactMl: 7.5,
  });
});

test('decimal inputs and an edited rate work with both decimal separators', () => {
  assert.deepEqual(calculate(decimal(' 12,5 '), decimal('7.5'), decimal('37,5')), {
    mg: 93.75, ml: 2.5, exactMl: 2.5,
  });
});

test('round to the nearest tenth ml, keeping mg based on the unrounded dose', () => {
  assert.equal(calculate(12.1, 10, 40).ml, 3);
  assert.deepEqual(calculate(12.2, 10, 40), { mg: 122, ml: 3.1, exactMl: 3.05 });
  assert.equal(calculate(1, 100.5, 1).ml, 100.5);
  assert.equal(calculate(1, 1, 40).ml, 0);
});

test('empty, zero and malformed values cannot yield a dose', () => {
  assert.equal(calculate(decimal(''), 10, 40), null);
  assert.equal(calculate(12, 0, 40), null);
  assert.equal(calculate(12, 10, 0), null);
  assert.equal(calculate(12, 10, -5), null);
  assert.equal(calculate(12, 10, decimal('4e1')), null);
  assert.equal(calculate(12, 10, decimal('4.0,1')), null);
});
