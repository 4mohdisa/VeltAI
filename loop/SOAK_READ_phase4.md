# Soak read list: Phase 4 (Row 31)

Files under src/app, src/lib and src/components read in full in the soak hunt, in the sorted order they were picked.

- src/app/(tabs)/_layout.tsx
- src/app/(tabs)/food.tsx: BUG FOUND (round 542). The calories card showed 0g fibre when no logged food carried a fibre figure; it now shows a dash, as Summary and Nutrition do.
