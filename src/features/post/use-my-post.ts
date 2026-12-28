import { useQuery } from '@tanstack/react-query';

import { fetchMyPost, postKeys } from './post-api';

/** One of the buyer's posts in full (GET /me/posts/:id). */
export function useMyPost(id: string) {
  return useQuery({ queryKey: postKeys.detail(id), queryFn: () => fetchMyPost(id), enabled: id.length > 0 });
}
