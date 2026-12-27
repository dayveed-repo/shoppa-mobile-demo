import { StateLayout } from './EmptyState';
import { Pill } from './Pill';

export type ErrorStateProps = {
  /** Plain-language message from getErrorMessage. */
  message: string;
  /** Usually the query's `refetch`; may return a promise (shows the loader). */
  onRetry: () => unknown;
  title?: string;
  testID?: string;
};

/** Shown when a page or list fails to load. Always offers Try again. */
export function ErrorState({
  message,
  onRetry,
  title = 'Something went wrong',
  testID = 'error-state',
}: ErrorStateProps) {
  return (
    <StateLayout icon="alert" tone="danger" title={title} message={message} testID={testID}>
      <Pill label="Try again" onPress={onRetry} variant="outline" />
    </StateLayout>
  );
}
