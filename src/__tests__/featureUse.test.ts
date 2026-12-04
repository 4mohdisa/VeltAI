// PHASE4_ROWS.md row 14a: each completed action records its feature through the
// one helper (src/lib/feedback/featureUse.ts), as a key and a time only.
import { act, create } from 'react-test-renderer';
import { createElement } from 'react';

import { api } from '@/lib/api';
import { useAIQuery } from '@/lib/data/aiBrain';
import { useFoodStore } from '@/lib/data/foodStore';
import { useGymStore } from '@/lib/data/gymStore';
import { applyFreeze, logGymSession, logMeal, savePlan } from '@/lib/data/mutations';
import { saveScannedItem } from '@/lib/data/scan';
import { isRecentUse, useFeatureUse } from '@/lib/feedback/featureUse';
import type { EntryMethod } from '@/lib/mock/data';

// Plain-node Jest project: declare the act environment so React does not warn.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock('@/lib/offline/queue', () => ({
  ...jest.requireActual('@/lib/offline/queue'),
  runOrQueue: jest.fn(async () => null),
  runOrQueueSequence: jest.fn(async () => null),
}));

const NOW = Date.UTC(2026, 10, 30, 9, 0, 0);
const MEAL = { name: 'Private soup', quantityG: 100, calories: 80, protein: 4, carbs: 10, fat: 2 };
const last = () => useFeatureUse.getState().last;

beforeEach(() => {
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  useFeatureUse.getState().reset();
  useFoodStore.getState().reset();
  useGymStore.getState().reset();
});
afterEach(() => jest.restoreAllMocks());

test.each<[EntryMethod, string]>([
  ['manual', 'food_logging'],
  ['voice', 'food_logging'],
  ['barcode', 'barcode_scan'],
  ['photo', 'photo_scan'],
])('a meal logged by %s records %s, with no food value kept', (method, feature) => {
  logMeal('Lunch', MEAL, method);
  expect(last()).toEqual({ feature, at: NOW });
});

test('a scan records on save, not while it is under review', () => {
  const id = useFoodStore.getState().logMeal('Lunch', MEAL, 'photo', true);
  expect(last()).toBeNull();
  saveScannedItem(id);
  expect(last()).toEqual({ feature: 'photo_scan', at: NOW });
});

test('a logged session records gym_session, and a repeat tap that logs nothing does not', () => {
  logGymSession();
  expect(last()).toEqual({ feature: 'gym_session', at: NOW });
  useFeatureUse.getState().reset();
  logGymSession();
  expect(last()).toBeNull();
});

test('a used freeze records streaks, and a refused one does not', async () => {
  jest.spyOn(api.gym, 'freeze').mockResolvedValue({} as never);
  useGymStore.setState((s) => ({ streak: { ...s.streak, freezesAvailable: 0 } }));
  await applyFreeze();
  expect(last()).toBeNull();
  useGymStore.setState((s) => ({ streak: { ...s.streak, freezesAvailable: 1 } }));
  await applyFreeze();
  expect(last()).toEqual({ feature: 'streaks', at: NOW });
});

test('a saved plan records goals, and a failed save does not', async () => {
  jest.spyOn(api.onboarding, 'get').mockResolvedValue({} as never);
  const put = jest.spyOn(api.goals, 'put').mockRejectedValueOnce(new Error('offline'));
  await expect(savePlan({ goal: 'track' })).rejects.toThrow('offline');
  expect(last()).toBeNull();
  put.mockResolvedValue({ calorie_target: 2000, protein_target: 100, carb_target: 200, fat_target: 60 } as never);
  await savePlan({ goal: 'track' });
  expect(last()).toEqual({ feature: 'goals', at: NOW });
});

test('an answered question records ai_insights, and one without an answer does not', async () => {
  const query = jest.spyOn(api.ai, 'query').mockResolvedValueOnce({ answer: '' } as never);
  let ask!: ReturnType<typeof useAIQuery>['ask'];
  const Probe = () => {
    ask = useAIQuery().ask;
    return null;
  };
  await act(async () => {
    create(createElement(Probe));
  });
  await act(async () => void (await ask('How am I doing?')));
  expect(last()).toBeNull();
  query.mockResolvedValue({ answer: 'Well.' } as never);
  await act(async () => void (await ask('How am I doing?')));
  expect(last()).toEqual({ feature: 'ai_insights', at: NOW });
});

test('a use is recent for ten minutes', () => {
  const use = { feature: 'goals', at: NOW } as const;
  expect(isRecentUse(use, NOW + 10 * 60 * 1000 - 1)).toBe(true);
  expect(isRecentUse(use, NOW + 10 * 60 * 1000)).toBe(false);
});
