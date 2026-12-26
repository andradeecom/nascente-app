import { renderHook, waitFor } from '@testing-library/react-native';
import { createQueryWrapper } from '@/test-utils/query-wrapper';
import { useAuthStore } from '@/stores/auth';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { usePlanDetail } from '../use-reading-plans';
import type { ReadingPlan } from '@/types/reading-plans';

jest.mock('@/hooks/use-revenuecat', () => ({ useIsProRevenueCat: () => false }));

it('denies a deep link to another account’s cached private plan', async () => {
  useAuthStore.setState({
    isAuthenticated: true,
    user: { id: 'b', email: 'b@example.test', firstName: 'B', lastName: '' },
  });
  usePlanCatalogStore.getState().addOwnPlan({ id: 'private', owner_id: 'a' } as ReadingPlan, []);
  const { result } = await renderHook(() => usePlanDetail('private'), createQueryWrapper());
  await waitFor(() => expect(result.current.isFetched).toBe(true));
  expect(result.current.data).toBeUndefined();
  expect(result.current.isError).toBe(true);
});
