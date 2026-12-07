// Data-access layer — the single seam between screens and data. Screens import
// from here (never from @/lib/mock directly). Reads = hooks ({ data, isLoading,
// error, refetch }); writes = imperative mutation functions; scan = async mocks.
// hooks.ts hands on four names of mutations.ts, which reach here through `export *`
// below, so its own are named one by one and each symbol has a single path.
export {
  GYM_SESSION_HYDRATE_LIMIT,
  fetchWeekLogs,
  fetchWeeklyMacros,
  hydrateFoodPreferences,
  hydrateGoals,
  hydrateGym,
  hydrateProfile,
  hydrateSubscription,
  refetchSubscription,
  storeInSession,
  useDailyMacros,
  useDashboard,
  useFibreConsumed,
  useFoodLog,
  useFoodPreferences,
  useFoodSearch,
  useGoals,
  useGym,
  usePlan,
  useSavedFoods,
  useServerEntitlement,
  useServerEntitlementRead,
  useUserProfile,
  useUserProfileRead,
  useWeeklyMacros,
} from './hooks';
export type { Async, FoodSearchState, GymData, MacroTotals, WeeklyMacroDay } from './hooks';
export * from './mutations';
export * from './scan';
export type { StoredMeal, StoredFoodItem, NewFoodItem } from './foodStore';
export type { Streak } from './gymStore';
export type { UserProfile } from './userStore';
