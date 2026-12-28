import { useQuery } from '@tanstack/react-query';

import { fetchMe } from './auth-api';
import { ME_QUERY_KEY } from './session-provider';

/** The signed-in user. Filled straight away after sign-up or log in. */
export function useMe() {
  return useQuery({ queryKey: ME_QUERY_KEY, queryFn: fetchMe, staleTime: 5 * 60_000 });
}
