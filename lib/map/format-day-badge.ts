// Day options arrive as "Day N" labels from parseCityDays. A card badge has room
// for one short line, so collapse them: "Day 1", "Days 1 & 3", "Days 1, 2, 3, 4",
// "Days 1, 2, 3, 4 +2". Up to four numbers still fit on that line, so only spill
// into a remainder count past that.
// Labels without a day number (parseCityDays' raw-string fallback) pass through.
const MAX_VISIBLE_DAYS = 4;

export function formatDayBadge(days: string[]): string {
  if (days.length === 0) return '';

  const numbers = days.map((day) => day.match(/\d+/)?.[0]).filter((n): n is string => Boolean(n));
  if (numbers.length !== days.length) {
    return days.join(', ');
  }

  if (numbers.length === 1) return `Day ${numbers[0]}`;
  if (numbers.length === 2) return `Days ${numbers[0]} & ${numbers[1]}`;
  if (numbers.length <= MAX_VISIBLE_DAYS) return `Days ${numbers.join(', ')}`;
  return `Days ${numbers.slice(0, MAX_VISIBLE_DAYS).join(', ')} +${numbers.length - MAX_VISIBLE_DAYS}`;
}
