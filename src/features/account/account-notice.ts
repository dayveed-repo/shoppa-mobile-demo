import type { ToastTone } from '@/components/ui/Toast';

/**
 * A toast for the Account tab to show when it's next in front, left by a
 * screen that has just closed (e.g. "Profile updated"). Taken once.
 */
type Notice = { message: string; tone: ToastTone };

let pending: Notice | null = null;

export function leaveAccountNotice(message: string, tone: ToastTone = 'info'): void {
  pending = { message, tone };
}

export function takeAccountNotice(): Notice | null {
  const notice = pending;
  pending = null;
  return notice;
}
