// The user's logged body weights (GET /api/body-weight), read on mount.
import { api, type BodyWeight } from '@/lib/api';
import { useApi } from './gymSchedule';

const isBodyWeights = (answer: unknown): boolean =>
  Array.isArray(answer) &&
  answer.every((r) => typeof r?.date === 'string' && typeof r?.weight === 'number' && typeof r?.created_at === 'string');

export function useBodyWeight(): {
  data: BodyWeight[];
  isLoading: boolean;
  error: boolean;
  refetch: () => void;
} {
  const { data, loading, isError, refetch } = useApi<BodyWeight[]>(() => api.bodyWeight.list(), [], [], isBodyWeights);
  return { data, isLoading: loading, error: isError, refetch };
}
