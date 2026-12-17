export function decimal(input) {
  const value = input.trim();
  return /^\d{0,6}(?:[.,]\d{0,6})?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
}

export function validCustom(drug) {
  if (!drug || typeof drug.name !== 'string' || !drug.name.trim() || drug.name.length > 64) return false;
  const { mg, ml, minMgKg, maxMgKg, minHours, maxHours, maxDailyMgKg, maxSingleMg, maxDoses } = drug;
  return [mg, ml, minMgKg, maxMgKg, minHours, maxHours, maxDailyMgKg, maxSingleMg, maxDoses]
    .every(value => Number.isFinite(value) && value >= 0.000001 && value < 1_000_000)
    && minMgKg <= maxMgKg && maxMgKg <= maxDailyMgKg
    && minHours <= maxHours && maxHours <= 24
    && Number.isInteger(maxDoses) && maxDoses <= 24;
}

export function calculate(weight, drug) {
  if (!Number.isFinite(weight) || weight <= 0) return null;

  const strength = drug.mg / drug.ml;
  const rawMaxMg = weight * drug.maxMgKg;
  const capExceeded = rawMaxMg > drug.maxSingleMg;
  const minMg = weight * drug.minMgKg;
  const dailyMg = weight * drug.maxDailyMgKg;
  const maxMg = Math.min(rawMaxMg, drug.maxSingleMg, dailyMg);
  const result = { capExceeded };

  if (drug.bands) {
    result.weightMin = drug.bands[0][0];
    result.weightMax = drug.bands.at(-1)[1];
    result.outsideWeight = weight < result.weightMin || weight > result.weightMax;
    if (result.outsideWeight) return result;

    // At a shared boundary the earlier row has the lower table dose.
    const band = drug.bands.find(([min, max]) => weight >= min && weight <= max);
    if (band) {
      const [, , single, daily, count, age, restriction] = band;
      result.leaflet = { singleMg: single, dailyMg: daily, singleMl: single / strength, dailyMl: daily / strength, count, age, restriction };
    }
  }

  if (minMg > maxMg) return { ...result, incompatible: true };

  const minMl = minMg / strength;
  const maxMl = maxMg / strength;
  const roundedMinMl = Math.ceil(minMl * 2) / 2;
  const roundedMaxMl = Math.floor(maxMl * 2) / 2;
  return {
    ...result,
    minMg, maxMg, minMl, maxMl,
    rounded: roundedMinMl > roundedMaxMl ? null : [roundedMinMl, roundedMaxMl],
    dailyMg, dailyMl: dailyMg / strength,
    maxDoses: Math.min(drug.maxDoses, Math.ceil(24 / drug.minHours), Math.floor(dailyMg / minMg)),
  };
}
