HANDOVER: Lume, branch loop/phase4 (repo 4mohdisa/VeltAI)

Rules that held every round: work only on loop/phase4; never switch, push, merge or commit (the loop script commits); never edit loop/NOTES_phase4.md; Node 22, TZ=Australia/Adelaide, jest --ci, LUME_TEST_LIVE_AI unset; no simulator or Maestro; new strings in en only, key added to ENGLISH_ONLY in src/__tests__/localeParity.test.ts; say "built and tested", never "verified".

ROWS
- Row 39: BUILT (data only, per Isa 8 Dec; morphing BodyFigure removed, moved to the 3D project).
- Row 41: PARTIAL (Strava done; WHOOP and Apple Health parked).
- Row 31 soak: rounds 6 to 12 done. Nothing is in progress.
- Last checkpoint, before row 41 and soak rounds 8 to 12: tsc 0 errors, 656 suites, 5642 tests.

BUILT, WITH PATHS
- Log weight and Your progress on Goals: src/app/profile/goals.tsx, src/lib/onboarding/bodyWeight.ts (shared validation, also used by onboarding/measurements.tsx).
- Weight trend data: src/lib/data/bodyWeightPoints.ts (one point per device day, latest wins, logged weight beats a Health sample), bodyWeightChange.ts, useBodyWeight.ts, useHealthBodyMass.ts.
- src/lib/body/progress.ts: weightEnds and bodyProgressInputs.
- Brand: src/components/display/BrandIcon.tsx, assets/brand/strava/, BRAND_ASSETS.md; used in src/app/profile/integrations.tsx.
- Subscription: failed server read now shows LoadFailedNotice; new hook useServerEntitlementRead in src/lib/data/hooks.ts.
- src/lib/data/index.ts lists hooks.ts exports by name, so a new hook must be added there.

DECISIONS
- Weight is sent in the unit typed. A failed save is not queued offline.
- Health read is gated on settings flag appleHealthEnabled (off by default, reset on sign-out).
- bodyProgressInputs mapping is my choice (Deurenberg estimate, body type offsets, training volume as a 0 to 1 share); needs confirming.
- WHOOP and Apple downloads mean accepting terms, so they are owner checks in OWNER_CHECKS_phase4.md.
- Render tests live in src/__tests__/render/, not under src/app/ (files there become routes).

NOT FIXED
- Row 11's real HealthKit provider and Settings switch do not exist; nothing can turn appleHealthEnabled on, and the Health read has only run against the mock.
- purchases.ts getCustomerInfo swallows store failures, so Subscription can show "Not subscribed" when the store is unreachable. I was told not to touch that file.
- Subscription reads the server record twice on open.
- The wide Strava logo and its SVG loading via expo-image are untested on a simulator or device; nothing this session was looked at on a device.
- Release builds always show "No plan yet" on Today's plan (owner decision, leave).
- The loop's soak record lags the repo: rounds 6 to 9 were already built when prompted.
- BODY3D_PLAN.md and assets/body3d belong to the 3D project; do not touch.

NEXT: soak round 13 on src/app/profile/account.tsx.