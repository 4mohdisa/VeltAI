HANDOVER, loop/phase4, 30 Nov 2026

ROWS (PHASE4_ROWS.md)
BUILT: 1-6 (with 2b-2d), 10-14 (with 12b), 15, 17, 29. PARTIAL: 6b, 7, 8, 9, 14a, 14b, 31. DIFFERENT: 16, 18-28, 30. Loop notes say 16 and 18 are BUILT; the file disagrees. Reconcile.

THIS SESSION
Row 18: header tests; checkPhoto guard on all three scan routes (400/413/415); Go 1.26.11 and x/text 0.41 (18 reachable findings to 0); npm audit 49 to 39, 0 critical.
14a: Help screen with feature picker, rating, My feedback; new feature_rating kind, GET /api/feedback, migration.
Row 7: paywall restore returns ok, cancelled or error.
Last full Jest: 351 suites, 2209 tests, before the restore change. tsc clean since. Go suite green after 14a.

IN PROGRESS
Nothing half done. Next: full Jest checkpoint, then row 7 StoreKit file. Simulator not run on new screens.

FILES
backend/internal/scan/scan.go, pipeline_handler.go; backend/internal/feedback; supabase/migrations/20261130000001_feedback_feature_rating.sql; src/app/profile/feedback.tsx; src/components/feedback; src/lib/feedback; src/lib/purchases/revenuecat.ts; src/app/onboarding/paywall.tsx; SECURITY_TEST_REPORT.md; OWNER_CHECKS_phase4.md.

DECISIONS
Scan body limit 24 MB (maxScanBody), image 15 MB decoded bytes.
npm audit fix rejected: it moves expo, expo-router and Clerk. Targeted lockfile update used.
Settings ratings obey the 30 day, daily and don't-ask-again rules; Isa to rule.
Restore cancel detected by code "1"; the SDK sets userCancelled on purchases only.
New strings en only, listed in localeParity.test.ts.

GOTCHAS
Shell defaults to Node 24: nvm use 22.
Run govulncheck inside backend/.
npm ci removes the local Xcode patch in node_modules/expo-modules-jsi (JavaScriptRuntime.swift); restore it.
Tests rendering skeletons must mock LoadingSkeleton.
Owner: apply the migration before deploying the backend; pin the Dockerfile Go patch.

NOT FIXED
14a: chip wiring, feature_rated, Ask me switch, don't-ask-again setting, npm run feedback.
Row 18: rate limits untested in report; injection test photo "hello" stops at 415 on /api/scan; corrupt files with a valid signature reach Gemini; HEIC/WebP skip the bitmap check; NUL byte 500 and redirect guard await Isa. Row 18 npm counts stale.
leaving_reason rows appear in export.
Profile and Subscription restore appear to show an error on cancel (untested).
Paywall: Restore pressable during purchase, Subscribe during restore.
Row 7 notes not updated.