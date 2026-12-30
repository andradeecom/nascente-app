import { syncAll } from '../run';
import { apiRequest } from '@/lib/api';
import { syncCollection } from '../collection';
import { syncEnrollments, syncPlanCompletions } from '../reading-plans';

jest.mock('@/lib/api-config', () => ({ apiOrigin: () => 'https://api.example.test' }));
jest.mock('@/lib/api', () => ({ apiRequest: jest.fn() }));
jest.mock('@/lib/posthog', () => ({ captureError: jest.fn(), log: { error: jest.fn() } }));
jest.mock('../descriptors', () => ({
  highlightsSync: { name: 'highlights' },
  notesSync: { name: 'notes' },
  bookmarksSync: { name: 'bookmarks' },
}));
jest.mock('../collection', () => ({ syncCollection: jest.fn() }));
jest.mock('../reading-progress', () => ({ syncReadingProgress: jest.fn() }));
jest.mock('../reading-plans', () => ({
  syncPlanCatalog: jest.fn(),
  syncEnrollments: jest.fn(),
  syncPlanCompletions: jest.fn(),
}));

const result = { pushed: 0, pulled: 0, errored: false };
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(syncCollection).mockResolvedValue(result);
  const progress = jest.requireMock('../reading-progress');
  const plans = jest.requireMock('../reading-plans');
  progress.syncReadingProgress.mockResolvedValue(result);
  plans.syncPlanCatalog.mockResolvedValue(result);
  plans.syncEnrollments.mockResolvedValue(result);
  plans.syncPlanCompletions.mockResolvedValue(result);
});

test.each(['free', 'pro', 'unavailable'])('study sync works when subscription is %s', async (tier) => {
  if (tier === 'unavailable') jest.mocked(apiRequest).mockRejectedValue(new Error('offline'));
  else jest.mocked(apiRequest).mockResolvedValue({ tier });
  const outcome = await syncAll('user');
  expect(jest.mocked(syncCollection).mock.calls.map(([descriptor]) => descriptor.name)).toEqual([
    'highlights',
    'bookmarks',
    'notes',
  ]);
  expect(syncEnrollments).toHaveBeenCalledTimes(tier === 'pro' ? 1 : 0);
  expect(syncPlanCompletions).toHaveBeenCalledTimes(tier === 'pro' ? 1 : 0);
  expect(outcome.errored).toBe(tier === 'unavailable');
});
