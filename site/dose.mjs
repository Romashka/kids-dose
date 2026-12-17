export const substances = {
  ibuprofen: { name: 'Ибупрофен', mgPerKg: 10, intervalHours: 6 },
  paracetamol: { name: 'Парацетамол', mgPerKg: 15, intervalHours: 4 },
};

export function decimal(input) {
  const value = input.trim();
  return /^\d{0,6}(?:[.,]\d{0,6})?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
}

export function positive(value) {
  return Number.isFinite(value) && value > 0;
}

export function calculate(weight, rate, concentration) {
  if (![weight, rate, concentration].every(positive)) return null;

  // Remove floating-point noise before rounding to the nearest 0.1 ml.
  const mg = Number((weight * rate).toPrecision(15));
  const exactMl = Number((mg / concentration).toPrecision(15));
  const ml = Math.round(exactMl * 10) / 10;
  return { mg, ml, exactMl };
}
