import { ApiError } from '@/lib/api';

/** The copy key for a failed food search. */
export const searchErrorKey = (error: Error) =>
  error instanceof ApiError && error.status === 429 ? 'food.empty.searchRateLimited' : 'food.empty.searchFailed';
