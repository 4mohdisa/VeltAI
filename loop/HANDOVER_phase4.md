HANDOVER, loop/phase4, after round 734

ROWS
As handed over, not rechecked: 36 of 39 BUILT. PARTIAL: 9 (copy), 23 (Maestro, sign in), 31 (soak). Owner check pending: 20, 26, 27. Row 28 BUILT by time box.

IN PROGRESS
Offline launch (row 31), reproduced, not fixed. Clerk retries 37 seconds (blank app), then reports signed out; the gate opens onboarding. `__experimental_resourceCache` on ClerkProvider in src/app/_layout.tsx made the test pass; reverted, as that file was out of scope. launchOffline.render.test.tsx holds it as test.failing; drop `.failing` with the fix.

DONE (row 31, rounds 718-732)
- Corrupt onboarding value no longer hangs launch.
- Gate, signup and paywall dispatch COLD_START, SIGNED_IN, ONBOARDING_COMPLETED.
- On a null token, the idle check and the refresh after a 401 ask the server; only its 401 ends the session.
- Launch links open the gate first.
- Edit-then-409 fixed.
- Failed Keychain reads never overwrite answers, queue or feedback state.
- Clerk token cache survives failed reads.

CHECKED
Round 733: tsc 0; Jest 413 suites, 3,101 tests. Round 734: tsc 0, its own file only. Not run: Go, simulator, real Clerk, device.

FILES
src/lib/auth/{ClerkBridge,appState,machine,clerkEnv}; src/app/{index,_layout,+native-intent}.tsx; src/lib/offline/queue.ts; src/lib/data/mutations.ts; src/lib/stores/onboarding.ts; src/lib/storage/secureStore.ts; AUTH_DISPATCH_DESIGN.md; OFFLINE_EDIT_409_DESIGN.md.

DECISIONS
- ClerkBridge never dispatches SIGNED_IN; screens own routing.
- readItem rejects on failure; getItem answers null.
- AUTH_DISPATCH_DESIGN.md was missing in round 722, so wiring preceded the design.

GOTCHAS
Node 22; jest --ci, never -u. Offline, Clerk's getToken gives null. Set fetch after requires in render tests. Reset expo-router storeRef per launch.

ISA
Review eight "owner review pending" lines in DECISIONS.md. Accept an experimental Clerk cache holding profile and session in the Keychain? Earlier: rotate Gemini key; apply 20261201000002 to hosted Supabase; deploy backend discard change.

NOT FIXED
- Notification settings overwritten after a failed read; analytics buffer too.
- Keychain unreadable over a second at launch starts signed out.
- Signing in after an offline launch may loop (untested).
- Unreadable 2xx or late 5xx edits not queued.
- Links before the gate answers, or while signed out, unguarded.
- Server rejecting a token Clerk accepts never ends the session; gate trusts the local flag; refresh moves onboarding to signedIn.
- Unknown onboarding values accepted.
- PRIVACY_DATA.md, ARCHITECTURE.md unchecked or stale. See KNOWN_ISSUES.md.

NEXT
Once _layout.tsx is allowed, add the cache; test reconnect, sign out, offline request waits, failed reads. Otherwise, notification settings.