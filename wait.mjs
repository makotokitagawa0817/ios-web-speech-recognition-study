// Only after a normal end with a final result. Use one monotonic clock in milliseconds.
export function remainingWaitMs(startAt, stopRequestedAt, endAt, now) {
  const previousDuration = stopRequestedAt - startAt;
  const wait = previousDuration < 20_000 ? 45_000 : 5_000;
  return Math.max(0, wait - (now - endAt));
}
