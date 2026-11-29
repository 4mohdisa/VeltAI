// Data mappers (src/lib/data/mappers.ts) — pure API-row → app-shape transforms.
import {
  isServerId,
  todayISO,
  mealsFromLogs,
  streakFromApi,
  sessionsFromApi,
  savedFoodFromApi,
  subscriptionFromApi,
  barcodeProductFromApi,
  foodResultFromApi,
} from '@/lib/data/mappers';
import type { FoodLog, GymStreak, GymSession, SavedFood, SubscriptionStatus, FoodSearchResult } from '@/lib/api';

function foodLog(o: Partial<FoodLog>): FoodLog {
  return {
    id: 'srv-1',
    user_id: 'u',
    date: '2026-07-14',
    meal_type: 'Lunch',
    food_name: 'Rice',
    brand: null,
    barcode: null,
    quantity: 100,
    unit: 'g',
    calories: 200,
    protein: 5,
    carbs: 40,
    fat: 1,
    fibre: 2,
    source: 'manual',
    created_at: '2026-07-14T12:30:00Z',
    ...o,
  };
}

test('todayISO is YYYY-MM-DD', () => {
  expect(todayISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test('isServerId distinguishes UUIDs from local ids', () => {
  expect(isServerId('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
  expect(isServerId('it_1')).toBe(false);
  expect(isServerId('s1')).toBe(false);
});

test('mealsFromLogs groups rows by slot and sums macros', () => {
  const meals = mealsFromLogs([
    foodLog({ id: 'a', calories: 200, protein: 5 }),
    foodLog({ id: 'b', calories: 300, protein: 10 }),
    foodLog({ id: 'c', meal_type: 'Breakfast', calories: 150 }),
  ]);
  const lunch = meals.find((m) => m.slot === 'Lunch');
  expect(lunch?.items).toHaveLength(2);
  expect(lunch?.calories).toBe(500);
  expect(lunch?.protein).toBe(15);
  expect(meals.find((m) => m.slot === 'Breakfast')?.calories).toBe(150);
});

// Audit 2026-08-06: dropping scan_session_id here meant a 'ready' row re-read
// after refresh lost its scan identity — saving it took /confirm's INSERT
// branch (a second food_logs row: the double-count back from the dead) and
// discarding it could never delete the server row. The confidence fields keep
// the review card's band and "Why?" panel real instead of blank after refresh.
test('mealsFromLogs keeps a hydrated scan row addressable: session id, server log id, confidence', () => {
  const meals = mealsFromLogs([
    foodLog({
      id: '550e8400-e29b-41d4-a716-446655440000',
      calories: 400,
      status: 'ready',
      scan_results: {
        scan_session_id: 'sess-42',
        confidence: { score: 55, label: 'High', factors: [{ name: 'plate', points: 20, message: 'plate detected' }] },
      } as never,
    }),
  ]);
  const item = meals[0].items[0];
  expect(item.scanSessionId).toBe('sess-42');
  expect(item.serverLogId).toBe('550e8400-e29b-41d4-a716-446655440000');
  expect(item.confidenceLabel).toBe('High');
  expect(item.confidenceFactors?.[0]?.message).toBe('plate detected');
  expect(item.confidence).toBeCloseTo(0.55);
});

test('mealsFromLogs sends an unknown meal_type to Snacks', () => {
  const meals = mealsFromLogs([foodLog({ meal_type: 'brunch' })]);
  expect(meals[0].slot).toBe('Snacks');
});

// The client half of the double-count fix. mealsFromLogs used to DROP `status`,
// so every hydrated row looked confirmed and foodStore.recompute's
// under-review exclusion could never fire on fetched data — a scan still
// awaiting review counted toward the day the moment the log refreshed.
test('mealsFromLogs carries status through so under-review rows stay out of totals', () => {
  const meals = mealsFromLogs([
    foodLog({ id: 'a', calories: 200, status: 'confirmed' }),
    foodLog({ id: 'b', calories: 500, status: 'ready' }),
  ]);
  const lunch = meals.find((m) => m.slot === 'Lunch');
  expect(lunch?.items.map((i) => i.status)).toEqual(['confirmed', 'ready']);
});

test('mealsFromLogs leaves status undefined for a non-scan row', () => {
  // A manual entry has no status lifecycle; undefined must count normally.
  const meals = mealsFromLogs([foodLog({ id: 'a', calories: 120 })]);
  expect(meals[0].items[0].status).toBeUndefined();
});

test('streakFromApi maps streak + derives gymLoggedToday/freezes', () => {
  const row: GymStreak = { current_streak: 5, longest_streak: 10, last_gym_date: todayISO(), freeze_used: false, last_freeze_date: null, total_days: 37 };
  const s = streakFromApi(row);
  expect(s.current).toBe(5);
  expect(s.longest).toBe(10);
  expect(s.totalGymDays).toBe(row.total_days);
  expect(s.freezesAvailable).toBe(1);
  expect(s.gymLoggedToday).toBe(true);
});

test('streakFromApi takes the total from total_days', () => {
  const row: GymStreak = { current_streak: 0, longest_streak: 0, last_gym_date: null, freeze_used: false, last_freeze_date: null, total_days: 1234 };
  expect(streakFromApi(row).totalGymDays).toBe(1234);
});

test('streakFromApi: a used freeze leaves 0 available', () => {
  const s = streakFromApi({ current_streak: 1, longest_streak: 1, last_gym_date: '2000-01-01', freeze_used: true, last_freeze_date: null, total_days: 0 });
  expect(s.freezesAvailable).toBe(0);
  expect(s.gymLoggedToday).toBe(false);
});

test('streakFromApi carries the active freeze day (V7: the calendar draws it on its date)', () => {
  const on = streakFromApi({ current_streak: 3, longest_streak: 3, last_gym_date: '2026-09-09', freeze_used: true, last_freeze_date: '2026-09-10', total_days: 0 });
  expect(on.freezeDate).toBe('2026-09-10');
  const off = streakFromApi({ current_streak: 3, longest_streak: 3, last_gym_date: '2026-09-09', freeze_used: false, last_freeze_date: null, total_days: 0 });
  expect(off.freezeDate).toBeNull();
});

test('sessionsFromApi maps rows and keeps an unrecorded duration null', () => {
  const rows: GymSession[] = [
    { id: 'g1', user_id: 'u', date: todayISO(), name: 'Push', notes: null, duration_minutes: null, created_at: '2026-07-14T00:00:00Z' },
  ];
  const out = sessionsFromApi(rows);
  expect(out[0].id).toBe('g1');
  expect(out[0].date).toBe('Today');
  expect(out[0].day).toBe(rows[0].date);
  // Was 0, which the history list rendered as a real "0 min" session. The
  // server said "unknown", so the app says unknown (see gymDurationHonesty).
  expect(out[0].durationMin).toBeNull();
  expect(out[0].effort).toBeNull();
});

test('savedFoodFromApi maps snake→camel', () => {
  const r: SavedFood = {
    id: 's1', user_id: 'u', food_name: 'Oats', brand: 'Quaker', barcode: null,
    calories: 380, protein: 13, carbs: 67, fat: 7, fibre: 10, serving_size: 40, serving_unit: 'g', created_at: '2026-07-14',
  };
  const f = savedFoodFromApi(r);
  expect(f).toMatchObject({ id: 's1', name: 'Oats', brand: 'Quaker', servingG: 40, calories: 380 });
});

test('subscriptionFromApi returns null for status none, maps otherwise', () => {
  const mock = { plan: 'Pro', price: 9.99, status: 'trial' as const, trialStart: new Date(), trialEnd: new Date(), renewsOn: new Date() };
  const none: SubscriptionStatus = { status: 'none', is_active: false, platform: null, plan_interval: null, expires_at: null };
  expect(subscriptionFromApi(none, mock)).toBeNull();
  const active: SubscriptionStatus = { status: 'active', is_active: true, platform: 'ios', plan_interval: 'month', expires_at: '2026-08-01T00:00:00Z' };
  expect(subscriptionFromApi(active, mock)?.status).toBe('active');
});

test('barcodeProductFromApi builds serving options', () => {
  const r: FoodSearchResult = {
    food_name: 'Cola', brand: 'Brand', barcode: '123', calories: 42, protein: 0, carbs: 11, fat: 0, fibre: 0,
    serving_size: 330, serving_unit: 'ml', source: 'off',
  };
  const p = barcodeProductFromApi(r);
  expect(p.name).toBe('Cola');
  expect(p.kcalPer100).toBe(42);
  expect(p.servingOptions).toContain(330);
});

describe('figures the food source does not have', () => {
  const row = (o: Partial<FoodSearchResult> = {}): FoodSearchResult => ({
    food_name: 'Cola', brand: '', barcode: '123', calories: 42, protein: 1, carbs: 11, fat: 2, fibre: null,
    serving_size: 330, serving_unit: 'ml', source: 'off', ...o,
  });
  const all = { calories: 42, protein: 1, carbs: 11, fat: 2 };

  test.each<[string, FoodSearchResult, object]>([
    ['missing calories are null', row({ calories: 0, missing: ['calories'] }), { ...all, calories: null }],
    ['missing protein is null', row({ protein: 0, missing: ['protein'] }), { ...all, protein: null }],
    [
      'every figure missing is null',
      row({ calories: 0, protein: 0, carbs: 0, fat: 0, missing: ['calories', 'protein', 'carbs', 'fat'] }),
      { calories: null, protein: null, carbs: null, fat: null },
    ],
    ['an empty list keeps the numbers', row({ missing: [] }), all],
    ['no list keeps the numbers', row(), all],
    ['a measured 0 stays 0', row({ protein: 0 }), { ...all, protein: 0 }],
    ['a kilojoule-only product keeps the kcal the server converted', row({ calories: 43 }), { ...all, calories: 43 }],
  ])('%s, from a search and from a barcode', (_label, r, want) => {
    expect(foodResultFromApi(r).per100).toEqual(want);
    expect(barcodeProductFromApi(r).per100).toEqual(want);
  });

  test('the fields the screens read today do not change', () => {
    const r = row({ calories: 0, missing: ['calories'] });
    expect(foodResultFromApi(r)).toMatchObject({
      name: 'Cola', brand: undefined, kcalPer100: 0, protein: 1, carbs: 11, fat: 2, fibre: null,
    });
    expect(barcodeProductFromApi(r)).toMatchObject({
      name: 'Cola', kcalPer100: 0, proteinPer100: 1, carbsPer100: 11, fatPer100: 2, fibrePer100: null,
    });
  });
});
