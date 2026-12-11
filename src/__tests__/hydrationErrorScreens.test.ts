// Failed reads say so, honestly. Reads the screens' source text:
// - each useHydration caller (CALLERS) renders LoadFailedNotice on a real error,
//   rather than letting what the store already held pass as current;
// - on those screens plus the streak, history, freeze and Energy screens (NOTICE_SCREENS), every
//   notice's message, both sides of a conditional t(loading ? ... : ...) included,
//   names what failed, claims no cause, and has en, es and fr copy;
// - since round 712, a notice this file cannot read fails the test, not skips it.
import { readFileSync } from 'fs';
import { join } from 'path';

const src = (p: string) => readFileSync(join(__dirname, '..', p), 'utf8');
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const CALLERS = [
  'app/(tabs)/index.tsx', //      Summary      — useDashboard
  'app/(tabs)/food.tsx', //       Food log     — useFoodLog
  'app/(tabs)/gym.tsx', //        Gym          — useGym
  'app/dashboard/nutrition.tsx', // Macros     — useFoodLog
  'app/food/saved.tsx', //        Saved foods  — useSavedFoods
  'app/profile/index.tsx', //     Settings     — useGym
];

test.each(CALLERS)('%s renders an honest failure state', (path) => {
  const s = code(src(path));
  expect(s).toContain('LoadFailedNotice');
  // and it is conditional on a real error, not always-on decoration
  expect(s).toMatch(/(loadError|dashError|gymError)\s*\?/);
});

test('the hook hands callers a real Error instead of a permanent null', () => {
  const hooks = code(src('lib/data/hooks.ts'));
  expect(hooks).toContain('setError(e instanceof Error ? e : new Error');
  expect(hooks).not.toMatch(/return \{ isLoading, error: null, refetch \}/);
});

test("Summary's reads each report an outage instead of resolving regardless", () => {
  // Without its own error each, Summary would call an outage a success and go
  // back to showing its seed as current.
  const hooks = code(src('lib/data/hooks.ts'));
  expect(hooks).toMatch(/error: foodError, refetch: refetchFood \} = useHydration\(hydrateTodayFoodLog\)/);
  expect(hooks).toMatch(/error: gymError, refetch: refetchGym \} = useHydration\(hydrateGym\)/);
});

test('a failed food read no longer hides rows the device already has', () => {
  // This line used to blank the whole list on error, so a failed refresh hid
  // local rows — including queued offline writes — behind an error screen.
  const s = code(src('app/(tabs)/food.tsx'));
  expect(s).not.toMatch(/if \(loadError \|\| loading \|\| itemCount === 0\) return \[\]/);
  expect(s).toMatch(/if \(itemCount === 0\) return \[\]/);
});

// The streak, history, freeze and Energy screens read through other hooks, so they are not
// CALLERS, but their notices make the same promise about their copy.
const NOTICE_SCREENS = [...CALLERS, 'app/gym/streak.tsx', 'app/gym/history.tsx', 'app/gym/freeze.tsx', 'app/energy.tsx'];

/** The copy keys of each notice's message: one for a plain t('key'), and both sides of a
 *  ternary, as in t(loading ? 'loadingKey' : 'failedKey'). */
const noticeKeys = (path: string): string[][] =>
  [...code(src(path)).matchAll(/LoadFailedNotice[^>]*?message=\{t\(([^)]*)\)\}/g)].map((m) =>
    [...m[1].matchAll(/'([^']+)'/g)].map((k) => k[1]),
  );

test('no screen invents a reason for the failure', () => {
  // The fetch layer supplies no user-facing cause, so the copy must not claim
  // one (no "server", "network down", "500", etc. in the notice messages).
  for (const path of NOTICE_SCREENS) {
    const messages = [...code(src(path)).matchAll(/LoadFailedNotice[^>]*message="([^"]+)"/g)].map((m) => m[1]);
    for (const msg of messages) {
      expect(msg).toMatch(/^Couldn't load/);
      expect(msg).not.toMatch(/server|network|offline|500|timeout/i);
    }
  }
  const copy = (locale: string, path: string): string =>
    path.split('.').reduce((node, key) => node[key], JSON.parse(src(`lib/i18n/locales/${locale}.json`)));
  const failedKeys: string[] = [];
  for (const path of NOTICE_SCREENS) {
    const notices = noticeKeys(path);
    // Every notice on the screen is read: one in a form this cannot read fails here, not silently.
    const rendered = code(src(path)).match(/<LoadFailedNotice/g)?.length ?? 0;
    expect({ path, read: notices.length }).toEqual({ path, read: rendered });
    expect(rendered).toBeGreaterThan(0);
    for (const keys of notices) {
      // Every notice names what failed. Its other text, if any, only says it is loading again.
      const failed = keys.filter((key) => /^Couldn't load/.test(copy('en', key)));
      expect({ path, keys, failed: failed.length > 0 }).toEqual({ path, keys, failed: true });
      failedKeys.push(...failed);
      for (const key of keys) {
        expect(copy('en', key)).toMatch(/^(Couldn't load|Loading )/);
        expect(copy('en', key)).not.toMatch(/server|network|offline|500|timeout/i);
        expect(copy('es', key)).toMatch(/\S/);
        expect(copy('fr', key)).toMatch(/\S/);
      }
    }
  }
  expect(failedKeys).toEqual(
    expect.arrayContaining(['dashboard.streakLoadError', 'gym.loadFailed', 'profile.loadFailed', 'dashboard.energyLoadFailed']),
  );
});
