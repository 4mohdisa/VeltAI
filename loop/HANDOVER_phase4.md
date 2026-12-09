HANDOVER: loop/phase4, Row 31 soak, rounds 347 to 362

ROWS
Row 39 is BUILT: manual weigh-in (Log weight on Goals) already existed, and only its tests were extended. Row 31 is still in soak. Round 362 was an app fix, so the counter is 0 of 10. Nothing is in progress.

BUILT (each fix has a render test that failed on the old code)
- src/app/(tabs)/index.tsx: macro rows hold the last read across midnight; energy cards keep their content during a re-read (weekPending).
- src/app/food/calendar.tsx: an already-read empty month stays during a re-read; the read flag resets on account change; dots count only after a read settles.
- src/app/dashboard/training.tsx: training energy follows the energy unit (two strings changed in en, es, fr); the energy card shows the load failure when this week's read fails.
- src/app/dashboard/week.tsx and src/app/energy.tsx: when this week's read fails they show the load failure with Retry, not last week's days.
- week.tsx also: chart title and spoken summary say Kilojoules under kJ (three en-only keys); Daily net day buttons speak day, net and unit.
- src/app/dashboard/plan.tsx: read, clean, no reads on it.

LAST FULL CHECKPOINT (round 360)
tsc 0 errors. Jest 716 suites, 5,903 tests. Go race with -count=1: 50 packages ok, no races. Rounds 361 and 362 ran related suites only.

DECISIONS
- Fix on the screen only; shared hooks stay unchanged. So the "newest day is 7 or more days old means failed read" check is copied on Week, Energy and Training.
- En-only keys go on ENGLISH_ONLY in src/__tests__/localeParity.test.ts.
- Fixtures with fixed dates pin the clock to the fixture week, because the server always returns the seven days ending on the date asked.
- Confirm the branch by reading .git/HEAD; no git commands.

GOTCHAS
- loop/NOTES_phase4.md is behind: rounds 355 to 362 are not recorded.
- allText throws on the Today screen; use findAll on children.
- The Week day button finder must exclude the In & out and Net switch.
- Source-text suites and the detailChrome snapshot pin Week labels.

FOR ISA
- Move the missing-week check into useEnergyRange?
- Food tab Retry decision (parked).
- Confirm manual weigh-in as the default source, and the bodyProgressInputs mapping.
- Kilojoule strings and day button labels are English for es and fr users.

NOT FIXED
- Today: a failed refresh swaps the energy cards for the load-failed text; just after midnight the Energy balance card says no data for today.
- Back from 7 or more days in the background, Week, Energy and Training energy show the load failure until the read lands.
- Net uses a plain hyphen; VoiceOver may not say "minus". Not checked on a device.

NEXT
Update loop/NOTES_phase4.md for rounds 355 to 362, then run a full checkpoint.