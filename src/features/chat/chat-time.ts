const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n: number) => String(n).padStart(2, '0');

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whole calendar days from `date` to `now` in the phone's time zone (0 = today). */
function daysAgo(date: Date, now: Date): number {
  return Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
}

function parse(iso: string): Date | null {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * A chat row's time, short like Figma (prompts/06-messaging.md): "now" in the
 * first minute, "5m" and "1h" today, "Yesterday", then "28 Dec", with the
 * year once it isn't this year ("28 Dec 2025").
 */
export function chatListTime(iso: string, now = new Date()): string {
  const date = parse(iso);
  if (!date) return '';
  const days = daysAgo(date, now);
  if (days <= 0) {
    const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60_000));
    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h`;
  }
  if (days === 1) return 'Yesterday';
  const dayMonth = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? dayMonth : `${dayMonth} ${date.getFullYear()}`;
}

/** The time under a bubble: 24-hour "14:50", like posts. */
export function bubbleTime(iso: string): string {
  const date = parse(iso);
  return date ? `${pad(date.getHours())}:${pad(date.getMinutes())}` : '';
}

/** The centred label between days in a chat: "Today", "Yesterday", "28 Dec 2026". */
export function chatDayLabel(iso: string, now = new Date()): string {
  const date = parse(iso);
  if (!date) return '';
  const days = daysAgo(date, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** True when both times fall on the same day in the phone's time zone. */
export function isSameDay(a: string, b: string): boolean {
  const x = parse(a);
  const y = parse(b);
  return Boolean(x && y && startOfDay(x).getTime() === startOfDay(y).getTime());
}
