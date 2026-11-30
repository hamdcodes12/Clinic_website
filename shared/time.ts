/** All appointment scheduling is in India Standard Time, independent of the visitor's device timezone. */
export function istNow() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16);
}
export function isFuture(date: string, time: string) {
  const raw = `${date}T${time}`;
  const parsed = new Date(`${raw}:00+05:30`);
  const day = new Date(`${date}T12:00:00Z`);
  return (
    Number.isFinite(+parsed) &&
    Number.isFinite(+day) &&
    day.toISOString().slice(0, 10) === date &&
    raw > istNow()
  );
}
