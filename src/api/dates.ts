// Calendar dates have no timezone. Timestamps, by contrast, describe an instant
// and are formatted in the viewer's local timezone.
export function displayDate(value: string): string {
  const calendar = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = calendar
    ? new Date(Number(calendar[1]), Number(calendar[2]) - 1, Number(calendar[3]))
    : new Date(value);
  return date.toLocaleDateString();
}
