export const minute = 60_000;
export const hour = 60 * minute;

export function lastIntake(entries, substance, now) {
  return entries.reduce((last, entry) =>
    entry.substance === substance && entry.time <= now && (!last || entry.time > last.time)
      ? entry : last, null);
}

export function nextIntakeTime(lastTime, intervalHours) {
  return lastTime + intervalHours * hour;
}

export function hasShortInterval(entries, substance, time, intervalHours) {
  return entries.some(entry =>
    entry.substance === substance && nextIntakeTime(Math.min(entry.time, time), intervalHours)
      > Math.max(entry.time, time),
  );
}

export function intakesInLastDay(entries, now) {
  return entries.filter(entry => entry.time > now - 24 * hour && entry.time <= now);
}

export function totalMg(entries, substance) {
  return entries.reduce((sum, entry) => entry.substance === substance ? sum + entry.mg : sum, 0);
}
