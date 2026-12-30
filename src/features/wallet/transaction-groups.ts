import type { WalletTransaction } from './wallet-api';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** "DECEMBER 2026", the heading over a month of history, in the phone's time zone. */
export function monthLabel(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : `${MONTHS[date.getMonth()].toUpperCase()} ${date.getFullYear()}`;
}

/** "29 Dec, 2026 14:24", as in Figma "wallet". */
export function transactionTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)}, ${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type TransactionSection = { title: string; data: WalletTransaction[] };

/** Newest-first history split into months, in the order given. */
export function groupByMonth(transactions: WalletTransaction[]): TransactionSection[] {
  const sections: TransactionSection[] = [];
  for (const transaction of transactions) {
    const title = monthLabel(transaction.createdAt);
    const last = sections.at(-1);
    if (last?.title === title) last.data.push(transaction);
    else sections.push({ title, data: [transaction] });
  }
  return sections;
}
