import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, decimal, validCustom } from '../site/dose.mjs';
import { medicines } from '../site/medicines.mjs';

const nurofen = medicines.find(drug => drug.id === 'nurofen');
const panadol = medicines.find(drug => drug.id === 'panadol');
const forte = medicines.find(drug => drug.id === 'ibufen-forte');
const custom = {
  name: 'Тестовый препарат', mg: 120, ml: 5,
  minMgKg: 4, maxMgKg: 6, maxDailyMgKg: 9, maxSingleMg: 65,
  minHours: 8, maxHours: 12, maxDoses: 4,
};

test('12 kg ibuprofen separates the reference range from the leaflet dose', () => {
  const result = calculate(12, nurofen);
  assert.deepEqual(result.rounded, [3, 6]);
  assert.deepEqual([result.minMg, result.maxMg, result.dailyMg, result.dailyMl], [60, 120, 360, 18]);
  assert.deepEqual([nurofen.minHours, nurofen.maxHours, result.maxDoses], [6, 8, 3]);
  assert.deepEqual([result.leaflet.singleMg, result.leaflet.dailyMg], [100, 300]);
});

test('12 kg paracetamol has a 5–7.5 ml reference range and four-dose limit', () => {
  const result = calculate(12, panadol);
  assert.deepEqual(result.rounded, [5, 7.5]);
  assert.deepEqual([result.minMg, result.maxMg, result.dailyMg, result.dailyMl], [120, 180, 720, 30]);
  assert.deepEqual([panadol.minHours, panadol.maxHours, result.maxDoses], [4, 6, 4]);
  assert.deepEqual([result.leaflet.singleMl, result.leaflet.dailyMl], [7, 28]);
});

test('decimal weights round inward and preserve the original range', () => {
  const result = calculate(decimal('12,3'), nurofen);
  assert.deepEqual([result.minMl, result.maxMl], [3.075, 6.15]);
  assert.deepEqual(result.rounded, [3.5, 6]);
});

test('a range containing no half-ml mark retains the exact values', () => {
  const result = calculate(1.5, custom);
  assert.deepEqual([result.minMl, result.maxMl], [0.25, 0.375]);
  assert.equal(result.rounded, null);
});

test('single-dose caps apply before rounding and warn at excessive weights', () => {
  const result = calculate(12, custom);
  assert.equal(result.capExceeded, true);
  assert.equal(result.maxMg, 65);
  assert.deepEqual(result.rounded, [2, 2.5]);
  assert.equal(calculate(24, custom).incompatible, true);
  assert.equal(calculate(40, nurofen).capExceeded, false);
  assert.equal(calculate(40.1, nurofen).capExceeded, true);
});

test('weight bands enforce the formulation bounds and leave leaflet gaps unfilled', () => {
  assert.equal(calculate(4.99, nurofen).outsideWeight, true);
  assert.equal(calculate(5, nurofen).outsideWeight, false);
  assert.equal(calculate(9.5, nurofen).leaflet, undefined);
  assert.equal(calculate(40.01, nurofen).outsideWeight, true);
  assert.equal(calculate(9.99, forte).outsideWeight, true);
  assert.equal(calculate(8, panadol).leaflet.singleMl, 4);
});

test('daily limits and interval can constrain the number of doses', () => {
  assert.equal(calculate(12, custom).maxDoses, 2);
  assert.equal(calculate(12, { ...custom, maxDailyMgKg: 40 }).maxDoses, 3);
  assert.equal(calculate(12, { ...custom, maxDailyMgKg: 40, minHours: 10 }).maxDoses, 3);
  assert.equal(calculate(12, { ...custom, maxDailyMgKg: 40, minHours: 12 }).maxDoses, 2);
});

test('rejects invalid numbers and contradictory custom parameters', () => {
  assert.equal(decimal('12.3'), 12.3);
  assert.equal(decimal('0,05'), 0.05);
  assert.ok(Number.isNaN(decimal('12.3.4')));
  assert.ok(Number.isNaN(decimal('1e3')));
  assert.equal(calculate(0, nurofen), null);
  assert.equal(validCustom(custom), true);
  assert.equal(validCustom({ ...custom, minMgKg: 7 }), false);
  assert.equal(validCustom({ ...custom, maxHours: 7 }), false);
  assert.equal(validCustom({ ...custom, maxDailyMgKg: 5 }), false);
  assert.equal(validCustom({ ...custom, maxDoses: 1.5 }), false);
  assert.equal(validCustom({ ...custom, ml: 0 }), false);
});
