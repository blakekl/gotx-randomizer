import { expect, it } from 'vitest';
import { displayDate } from '../../../api/dates';

it('keeps calendar-only days unchanged in the viewer timezone', () => {
  expect(displayDate('2026-01-01')).toBe(new Date(2026, 0, 1).toLocaleDateString());
});
it('renders an instant in the viewer timezone rather than stripping its clock', () => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  // Explicit boundary assertions are exercised by the west/east verification commands.
  if (zone === 'America/Los_Angeles') {
    expect(displayDate('2026-01-01T01:00:00Z')).toBe(new Date(2025, 11, 31).toLocaleDateString());
  } else if (zone === 'Asia/Tokyo') {
    expect(displayDate('2026-01-01T01:00:00Z')).toBe(new Date(2026, 0, 1).toLocaleDateString());
  } else {
    expect(displayDate('2026-01-01T01:00:00Z')).toBe(new Date('2026-01-01T01:00:00Z').toLocaleDateString());
  }
});
