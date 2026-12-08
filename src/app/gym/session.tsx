// Gym check-in / logging screen. Reads today's template (useToday) and lets the
// user tick each planned exercise off, log actual sets (strength) or duration
// (cardio), and add extra exercises via the ExercisePicker. Finishing best-effort
// creates a session, logs the exercises, and marks the day complete — every step
// wrapped so a backend failure still leaves the screen with a toast.
import type { JSX } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, KeyboardAvoidingView, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutUp } from 'react-native-reanimated';
import { router, useLocalSearchParams, useNavigation, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { ExercisePicker, ParameterForm, type PlannedValues } from '@/components/gym';
import { NumberEntryBar, type NumberEntryMode } from '@/components/common/NumberEntryBar';
import { Card, EmptyState, LoadFailedNotice, Skeleton, showToast } from '@/components/display';
import { Button, SliderField } from '@/components/forms';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import { Screen } from '@/components/navigation/Screen';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import type { ExerciseLibraryItem, GymExerciseInput, LoggedParameters, ParameterSchema } from '@/lib/api';
import { lastSetsFor, useGymRange, type LastSets } from '@/lib/data/gymRange';
import { useToday } from '@/lib/data/gymSchedule';
import { currentStreak, useGymStore } from '@/lib/data/gymStore';
import { hydrateGym } from '@/lib/data/hooks';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { color, motion, radius, ROUNDED_FACE_BY_WEIGHT, space, surface } from '@/lib/design/tokens';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { haptics } from '@/lib/haptics';
import { usePushOnce } from '@/lib/nav';
import { logGymSession } from '@/lib/data';
import { entryNumber } from '@/lib/numberEntry';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useUnitPreferences } from '@/lib/settings/store';
import type { WeightUnit } from '@/lib/units';

// One row in the checklist — a planned template exercise or a user-added extra.
type Row = {
  key: string;
  name: string;
  isCardio: boolean;
  planned: PlannedValues;
  /** How this exercise was last logged; seeds the sets in place of the plan. */
  last?: LastSets | null;
  isExtra: boolean;
  exerciseId?: string; // library id, for the parameter form preview/last-logged
  schema?: ParameterSchema | null; // cardio parameter schema, when present
};

// Where the "How did it go?" chooser lands. Each value opens the view that
// already exists for that answer; anything else (or nothing) is the plain
// check-in the screen has always opened with.
const SESSION_MODES = ['adjust', 'ticklist', 'picker'] as const;
type SessionMode = (typeof SESSION_MODES)[number];

const isSessionMode = (v: string | undefined): v is SessionMode =>
  v !== undefined && (SESSION_MODES as readonly string[]).includes(v);

type SetEntry = { reps: string; weight: string };
type RowState = {
  checked: boolean;
  expanded: boolean; // inline log form open
  sets: SetEntry[]; // strength
  unit?: string; // the weight unit `sets` were seeded in, kept if a later history read changes the seed
  duration: string; // cardio (no-schema fallback)
  distance: string; // cardio (no-schema fallback)
  params: LoggedParameters; // cardio with a schema
  rpe?: number; // strength RPE (1-10)
};

// Shared empty state — always spread, never mutated.
const EMPTY_STATE: RowState = { checked: false, expanded: false, sets: [], duration: '', distance: '', params: {} };

/** "Set 1" gutter — every value box lines up on one edge (design §3.2). */
const SET_LABEL_WIDTH = 46;

// ponytail: sets prefill from the last 90 days of sessions (one read through
// useGymRange); an exercise last done before that falls back to the plan. Widen
// the window, or add a per-exercise "last logged" read, if that matters.
const HISTORY_DAYS = 90;

/** The design's value box: 40pt tall with a 16/20 rounded figure. No token
 *  covers either, and 40 is deliberately below the 44pt tap target because the
 *  box sits inside a 44pt row. */
const VALUE_BOX_HEIGHT = 40;
const VALUE_FONT_SIZE = 16;
const VALUE_LINE_HEIGHT = 20;

/** The numbers this screen types into, with the design's pad captions, keyboards
 *  and in-box unit suffixes. The design caps every one of them at five digits. A set's
 *  weight has no fixed suffix: it names the unit the set is saved in. */
type PadField = 'weight' | 'reps' | 'duration' | 'distance';
const PADS: Record<PadField, { labelKey: string; mode: NumberEntryMode; unitKey?: string }> = {
  weight: { labelKey: 'gymSession.padWeightUnit', mode: 'decimal' },
  reps: { labelKey: 'gymSession.padReps', mode: 'numeric', unitKey: 'gymSession.unitReps' },
  duration: { labelKey: 'gymSession.padMinutes', mode: 'numeric', unitKey: 'gymSession.unitMin' },
  // The design logs cardio as speed segments and has no distance pad; this app
  // stores a distance, so the caption names what it actually saves.
  distance: { labelKey: 'gymSession.padDistance', mode: 'decimal', unitKey: 'gymSession.unitKm' },
};
const PAD_MAX_LENGTH = 5;

/** Which value the bar is docked under: the design keys it by field, row and set
 *  index the same way ("kg:3:1"). */
type PadTarget = { field: PadField; rowKey: string; index: number };
const samePad = (a: PadTarget | null, b: PadTarget) =>
  a != null && a.field === b.field && a.rowKey === b.rowKey && a.index === b.index;

// The values a row's sets start from: how the exercise was last logged, else the plan.
// A last weight keeps its own unit, or none: never the plan's.
const seedOf = (row: Row) => ({
  ...row.planned,
  ...row.last,
  ...(row.last?.weight != null && { weight_unit: row.last.weight_unit }),
});

// The unit a weight is in: the one recorded with it, else the user's weight unit.
const unitOf = (values: { weight_unit?: string }, weightUnit: WeightUnit) => values.weight_unit ?? weightUnit;

// Prefill the log form with one row per set, seeded with the reps and weight the
// exercise was last logged with, else the planned ones, and the unit that weight is in.
function seedSets(row: Row, weightUnit: WeightUnit): Pick<RowState, 'sets' | 'unit'> {
  const p = seedOf(row);
  const count = Math.min(Math.max(p.sets ?? 3, 1), 12);
  const reps = p.reps != null ? String(p.reps) : '';
  const weight = p.weight != null ? String(p.weight) : '';
  return { sets: Array.from({ length: count }, () => ({ reps, weight })), unit: unitOf(p, weightUnit) };
}

// Extras arrive already-logged (the user just set their planned values in the picker).
function seededState(row: Row, weightUnit: WeightUnit): RowState {
  if (row.isCardio) {
    return {
      ...EMPTY_STATE,
      checked: true,
      duration: row.planned.duration_minutes != null ? String(row.planned.duration_minutes) : '',
    };
  }
  return { ...EMPTY_STATE, checked: true, ...seedSets(row, weightUnit) };
}

// What an untouched PLANNED row starts as. The chooser's two plan-shaped
// answers change it rather than seeding state up front: 'ticklist' ("Only some
// of it") starts everything ticked, to untick what was skipped, and 'adjust'
// ("Different weights") additionally opens each row's numbers. Extras are never
// affected — the picker already writes their state when they are added.
function initialStateFor(row: Row, mode: SessionMode | undefined, weightUnit: WeightUnit): RowState {
  if (row.isExtra) return EMPTY_STATE;
  if (mode === 'adjust') return { ...seededState(row, weightUnit), expanded: true };
  if (mode === 'ticklist') return seededState(row, weightUnit);
  return EMPTY_STATE;
}

function summaryOf(row: Row, t: TFunction, weightUnit: WeightUnit): string {
  const p = row.planned;
  if (row.isCardio) {
    return p.duration_minutes != null ? t('gym.loggedMinutes', { minutes: p.duration_minutes }) : t('gymSession.cardio');
  }
  const sets = { sets: p.sets ?? '?', reps: p.reps ?? '?' };
  return p.weight != null
    ? t('gymSession.plannedSetsWeight', { ...sets, weight: p.weight, unit: unitOf(p, weightUnit) })
    : t('gymSession.plannedSets', sets);
}

// Collapse a row's state into the single GymExercise the API stores (one row per
// exercise): the top set by weight drives weight/reps; sets = how many logged. The
// weight is in the unit the sets were seeded in.
function inputFor(row: Row, st: RowState | undefined, weightUnit: WeightUnit): GymExerciseInput | null {
  if (!st || !st.checked) return null;
  if (row.isCardio) {
    // Schema-driven cardio → send the captured parameters (the backend computes
    // calories). No schema → fall back to the free-text duration/distance note.
    if (row.schema && Object.keys(st.params).length > 0) {
      return { name: row.name, parameters: st.params, rest_seconds: row.planned.rest_seconds };
    }
    const parts: string[] = [];
    const dur = entryNumber(st.duration);
    const dist = entryNumber(st.distance);
    if (dur != null) parts.push(`${dur} min`);
    if (dist != null) parts.push(`${dist} km`);
    return { name: row.name, rest_seconds: row.planned.rest_seconds, notes: parts.length > 0 ? parts.join(' · ') : undefined };
  }
  let top: { reps?: number; weight: number } | null = null;
  let firstReps: number | undefined;
  for (let i = 0; i < st.sets.length; i++) {
    const reps = entryNumber(st.sets[i].reps);
    const weight = entryNumber(st.sets[i].weight);
    if (i === 0) firstReps = reps;
    if (weight != null && (top === null || weight > top.weight)) top = { reps, weight };
  }
  return {
    name: row.name,
    sets: st.sets.length > 0 ? st.sets.length : undefined,
    reps: top?.reps ?? firstReps,
    weight: top?.weight,
    weight_unit: top !== null ? st.unit : undefined,
    rest_seconds: row.planned.rest_seconds,
    rpe: st.rpe != null && st.rpe >= 1 ? st.rpe : undefined, // 0 = "not set"
  };
}

// A workout ticked here belongs to the session it was ticked in: a new one starts afresh,
// and a Finish whose status read ends after it saves nothing.
export default function GymSessionScreen(): JSX.Element {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <GymSession key={session} session={session} />;
}

function GymSession({ session }: { session: number }): JSX.Element {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const weightUnit = useUnitPreferences().weight;
  const { today, loading, isError, refetch } = useToday();
  const { sessions: history } = useGymRange(HISTORY_DAYS, useLocalDay());
  const navigation = useNavigation();
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const mode = isSessionMode(modeParam) ? modeParam : undefined;

  // Same entering/exiting treatment as the food log row (src/app/(tabs)/food.tsx):
  // FadeInDown/FadeOutUp, dropping to a plain FadeIn/FadeOut under Reduce Motion
  // (HIG §7.3). Entering only applies to an extra picked via "Something else" —
  // planned rows are already on screen when this mounts, not something the user
  // just added, so they keep their current no-animation first paint.
  const reduceMotion = useReduceMotion();
  const rowEntering = reduceMotion ? FadeIn.duration(motion.duration.snap) : FadeInDown.duration(motion.duration.snap);
  const rowExiting = reduceMotion ? FadeOut.duration(motion.duration.snap) : FadeOutUp.duration(motion.duration.snap);

  const [states, setStates] = useState<Record<string, RowState>>({});
  const [extras, setExtras] = useState<Row[]>([]);
  // 'picker' is "Something else" — the library opens over the check-in.
  const [pickerVisible, setPickerVisible] = useState(mode === 'picker');
  const [saving, setSaving] = useState(false);
  const [statusFailed, setStatusFailed] = useState(false);
  // Set while the "already logged today" sheet is open: the toast its save will show.
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null);
  // Which value the docked bar is editing, and its raw entry string. One at a
  // time, as the design does.
  const [pad, setPad] = useState<PadTarget | null>(null);
  const [entry, setEntry] = useState('');
  const extraSeq = useRef(0);
  const checkingRef = useRef(false); // true while Finish reads the gym status
  const leavingRef = useRef(false); // true once we intentionally navigate away (skip the guard)

  const plannedRows = useMemo<Row[]>(
    () =>
      (today?.exercises ?? []).map((te) => ({
        key: te.id,
        name: te.exercise?.name ?? t('gymSession.exerciseFallback'),
        last: te.exercise ? lastSetsFor(te.exercise.name, history, today?.session_id ?? null) : null,
        isCardio: te.exercise?.exercise_type === 'cardio',
        planned: {
          sets: te.planned_sets ?? undefined,
          reps: te.planned_reps ?? undefined,
          weight: te.planned_weight ?? undefined,
          weight_unit: te.planned_weight_unit ?? undefined,
          duration_minutes: te.planned_duration_minutes ?? undefined,
          rest_seconds: te.rest_seconds ?? undefined,
        },
        isExtra: false,
        exerciseId: te.exercise?.id,
        schema: te.exercise?.parameter_schema ?? null,
      })),
    [today, history, t],
  );

  const rows = useMemo(() => [...plannedRows, ...extras], [plannedRows, extras]);
  const hasExercises = rows.length > 0;
  // The log sheet (which always sets a mode) has read today before it opens this
  // screen. Opened directly, a failed read leaves the day unknown: no save.
  const dayUnknown = isError && !today && (mode === undefined || !hasExercises);
  // Every read goes through this, so an untouched row looks the same to the
  // rows, to `dirty` and to the completion rate.
  const stateOf = (row: Row) => states[row.key] ?? initialStateFor(row, mode, weightUnit);
  const dirty = rows.some((r) => stateOf(r).checked);
  // A ticked row whose form has values sends them as its parameters (inputFor).
  // ParameterForm leaves out a refused value, so a required field missing there
  // would be refused by the backend and the queued workout dropped.
  const requiredMissing = rows.some((r) => {
    const st = stateOf(r);
    return (
      st.checked &&
      Object.keys(st.params).length > 0 &&
      (r.schema?.fields ?? []).some((f) => f.required && st.params[f.key] === undefined)
    );
  });

  const toggleCheck = (row: Row) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      return { ...prev, [row.key]: { ...cur, checked: !cur.checked } };
    });

  const onLogPress = (row: Row) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      if (cur.expanded) return { ...prev, [row.key]: { ...cur, expanded: false } };
      if (row.isCardio) {
        return {
          ...prev,
          [row.key]: {
            ...cur,
            expanded: true,
            checked: true,
            duration:
              cur.duration || (row.planned.duration_minutes != null ? String(row.planned.duration_minutes) : ''),
          },
        };
      }
      const seeded = cur.sets.length > 0 ? {} : seedSets(row, weightUnit);
      return { ...prev, [row.key]: { ...cur, expanded: true, checked: true, ...seeded } };
    });

  const updateSet = (row: Row, idx: number, field: keyof SetEntry, value: string) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      const sets = cur.sets.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
      return { ...prev, [row.key]: { ...cur, sets, checked: true } };
    });

  const addSet = (row: Row) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      const last = cur.sets[cur.sets.length - 1];
      if (last) return { ...prev, [row.key]: { ...cur, sets: [...cur.sets, { ...last }], checked: true } };
      const { sets, unit } = seedSets(row, weightUnit);
      return { ...prev, [row.key]: { ...cur, sets: sets.slice(0, 1), unit, checked: true } };
    });

  // Logging fewer sets than planned. Removing the last set unticks the row, so a
  // row with no sets is not saved. The pad closes: its set index may have shifted.
  const removeSet = (row: Row, idx: number) => {
    setPad((open) => (open?.rowKey === row.key ? null : open));
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      const sets = cur.sets.filter((_, i) => i !== idx);
      return { ...prev, [row.key]: { ...cur, sets, checked: sets.length > 0 } };
    });
  };

  const updateCardio = (row: Row, field: 'duration' | 'distance', value: string) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      return { ...prev, [row.key]: { ...cur, [field]: value, checked: true } };
    });

  const setParams = (row: Row, params: LoggedParameters) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      return { ...prev, [row.key]: { ...cur, params, checked: true } };
    });

  const setRpe = (row: Row, rpe: number) =>
    setStates((prev) => {
      const cur = prev[row.key] ?? initialStateFor(row, mode, weightUnit);
      return { ...prev, [row.key]: { ...cur, rpe } };
    });

  // Tapping the open value closes the bar, any other value switches it, and the
  // entry string always restarts empty.
  const startEdit = (target: PadTarget) => () => {
    setEntry('');
    setPad((open) => (samePad(open, target) ? null : target));
  };

  // The bar writes the sanitised STRING into the same state the boxed fields
  // used to fill, so an emptied value stays unset rather than becoming a 0.
  const applyPad = (text: string) => {
    setEntry(text);
    if (!pad) return;
    const row = rows.find((r) => r.key === pad.rowKey);
    if (!row) return;
    if (pad.field === 'reps' || pad.field === 'weight') updateSet(row, pad.index, pad.field, text);
    else updateCardio(row, pad.field, text);
  };

  // A field's unit: a set's weight is in the unit its sets were seeded in, the one inputFor saves.
  const unitFor = (target: PadTarget): string => {
    const { unitKey } = PADS[target.field];
    if (unitKey) return t(unitKey);
    const row = rows.find((r) => r.key === target.rowKey);
    return (row && stateOf(row).unit) ?? weightUnit;
  };

  // The design's value box: the number and its unit on a tile that lights up
  // while its pad is open. Tapping it again closes the pad.
  const valueBox = (target: PadTarget, value: string, accessibilityLabel: string) => (
    <Pressable
      onPress={startEdit(target)}
      minTapTarget={false}
      accessibilityLabel={accessibilityLabel}
      style={{
        flex: 1,
        minHeight: VALUE_BOX_HEIGHT,
        borderRadius: radius.md,
        backgroundColor: samePad(pad, target) ? surface.tilePressed : surface.tile,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
      }}
    >
      <Text
        color={value ? color.label : color.tertiaryLabel}
        style={{
          fontSize: VALUE_FONT_SIZE,
          lineHeight: VALUE_LINE_HEIGHT,
          fontFamily: ROUNDED_FACE_BY_WEIGHT['600'],
        }}
      >
        {value || '—'}
      </Text>
      <Text variant="caption" color={color.tertiaryLabel}>
        {unitFor(target)}
      </Text>
    </Pressable>
  );

  const onPickExtra = (exercise: ExerciseLibraryItem, planned: PlannedValues) => {
    const key = `extra_${extraSeq.current++}`;
    const row: Row = {
      key,
      name: exercise.name,
      isCardio: exercise.exercise_type === 'cardio',
      planned,
      isExtra: true,
      exerciseId: exercise.id,
      schema: exercise.parameter_schema ?? null,
    };
    setExtras((e) => [...e, row]);
    setStates((prev) => ({ ...prev, [key]: seededState(row, weightUnit) }));
    setPickerVisible(false);
  };

  // Un-add an extra exercise picked in error. Local-only, by design: nothing on
  // this screen is sent to the server until Finish workout — an extra has no
  // GymExercise id yet for DELETE /api/gym/exercises/{id} to address, so there
  // is nothing to call. Planned (template) rows aren't removable here; they
  // come from the day's schedule, not something the user added.
  const removeExtra = (row: Row) => {
    setExtras((e) => e.filter((r) => r.key !== row.key));
    setStates((prev) => {
      const { [row.key]: _removed, ...rest } = prev;
      return rest;
    });
    if (pad?.rowKey === row.key) setPad(null);
  };

  const saveWorkout = useCallback(
    async (successMessage: string) => {
      if (leavingRef.current) return;
      leavingRef.current = true;
      setSaving(true);

      const all = [...plannedRows, ...extras];
      const inputs = all
        .map((r) => inputFor(r, states[r.key] ?? initialStateFor(r, mode, weightUnit), weightUnit))
        .filter((x): x is GymExerciseInput => x !== null);
      const doneCount = plannedRows.filter((r) => (states[r.key] ?? initialStateFor(r, mode, weightUnit)).checked).length;
      const rate = plannedRows.length > 0 ? doneCount / plannedRows.length : undefined;

      // create → N exercises → complete goes through the offline queue as ONE
      // ordered unit sharing an idempotency key: offline it replays in order on
      // reconnect, a replay can never create a second session, and a partial
      // flush can't leave exercises orphaned from their session.
      logGymSession(
        { durationMin: today?.template?.estimated_duration_minutes ?? undefined },
        { name: today?.template?.name ?? undefined, exercises: inputs, completionRate: rate },
      );
      haptics.success();
      showToast({ message: successMessage, tone: 'success' });

      if (router.canGoBack()) router.back();
      else {
        setSaving(false);
        // Saved: the next Finish needs fresh ticks, even in a mode that opens ticked.
        setStates((prev) =>
          Object.fromEntries(all.map((r) => [r.key, { ...(prev[r.key] ?? initialStateFor(r, mode, weightUnit)), checked: false }])),
        );
        // A full read, not a background one: if it fails the day is unknown, so the load
        // failure replaces Finish and the day cannot be saved again unconfirmed.
        refetch();
      }
    },
    [plannedRows, extras, states, today, mode, refetch, weightUnit],
  );

  // Opened at the root, a save leaves the screen open with every row unticked. The
  // guard stays set until those rows have rendered, so a second tap in the same
  // frame cannot finish the ticks just saved and ask to save them again.
  useEffect(() => {
    leavingRef.current = false;
  }, [states]);

  // A second workout on a logged day is allowed, but only once the user confirms it.
  // This device's own log counts too: the server may not have it yet (offline queue).
  // Opened directly, the status is read again first: this device cannot know about
  // a workout logged elsewhere. The rows are locked while it runs, so what is saved
  // is what was finished.
  const finishWorkout = useCallback(
    async (successMessage: string) => {
      // A save already under way: a second tap in the same frame would read today as
      // logged by it and ask to save again.
      if (checkingRef.current || leavingRef.current) return;
      if (!dirty) {
        showToast({ message: t('gymSession.nothingTicked'), tone: 'warn' });
        return;
      }
      if (requiredMissing) {
        showToast({ message: t('gymSession.durationRequired'), tone: 'warn' });
        return;
      }
      const alreadyLogged = () =>
        today?.already_checked_in || currentStreak(useGymStore.getState().streak).gymLoggedToday;
      if (mode === undefined && !alreadyLogged()) {
        checkingRef.current = true;
        setSaving(true);
        setPad(null);
        try {
          await hydrateGym();
          setStatusFailed(false);
        } catch {
          setStatusFailed(true);
          return;
        } finally {
          checkingRef.current = false;
          setSaving(false);
        }
        if (queueSession() !== session) return;
      }
      if (alreadyLogged()) setConfirmMessage(successMessage);
      else void saveWorkout(successMessage);
    },
    [dirty, requiredMissing, mode, today, saveWorkout, t, session],
  );

  const closeConfirm = () => setConfirmMessage(null);
  const saveAnyway = () => {
    if (confirmMessage === null) return;
    closeConfirm();
    void saveWorkout(confirmMessage);
  };

  // Intercept every back path (header tap, swipe, hardware back) once something is
  // logged, so an accidental exit offers to save. addListener (not setState) keeps
  // this effect side-effect-free per the set-state-in-effect rule.
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (leavingRef.current || !dirty) return;
      e.preventDefault();
      Alert.alert(t('gymSession.unsavedTitle'), t('gymSession.unsavedMessage'), [
        {
          text: t('gymSession.discard'),
          style: 'destructive',
          onPress: () => {
            leavingRef.current = true;
            navigation.dispatch(e.data.action);
          },
        },
        { text: t('gymSession.save'), onPress: () => void finishWorkout(t('gymSession.progressSaved')) },
        // Abort and resume the workout — without this the user is forced to either
        // discard or exit-with-save (AUDIT_REPORT.md M2).
        { text: t('gymSession.keepEditing'), style: 'cancel' },
      ]);
    });
    return unsub;
  }, [navigation, dirty, finishWorkout, t]);

  const renderRow = (row: Row) => {
    const st = stateOf(row);
    return (
      <Animated.View key={row.key} entering={row.isExtra ? rowEntering : undefined} exiting={rowExiting}>
        <Card variant="elevated">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Pressable
            onPress={() => toggleCheck(row)}
            haptic={false}
            minTapTarget={false}
            hitSlop={10}
            accessibilityLabel={t(st.checked ? 'gymSession.rowDone' : 'gymSession.rowNotDone', { name: row.name })}
            accessibilityState={{ checked: st.checked }}
            accessibilityRole="checkbox"
          >
            <Icon
              name={st.checked ? 'checkmark-circle' : 'ellipse'}
              size={26}
              color={st.checked ? color.primary : color.light3}
            />
          </Pressable>

          <Pressable
            onPress={() =>
              pushOnce(`/gym/exercise-progress?name=${encodeURIComponent(row.name)}` as Href)
            }
            haptic={false}
            minTapTarget={false}
            accessibilityLabel={t('gymSession.viewProgress', { name: row.name })}
            style={{ flex: 1, gap: space.xs }}
          >
            <Text variant="bodyMedium" color={color.label} numberOfLines={1}>
              {row.name}
              {row.isExtra ? `  ${t('gymSession.added')}` : ''}
            </Text>
            <Text variant="footnote" color={color.secondaryLabel}>
              {summaryOf(row, t, weightUnit)}
            </Text>
          </Pressable>

          <Button
            title={st.expanded ? t('gymSession.hide') : t('gymSession.log')}
            variant="secondary"
            fullWidth={false}
            onPress={() => onLogPress(row)}
          />

          {/* Undo an extra picked in error — not offered on a planned (template)
              row, which isn't something the user added. */}
          {row.isExtra ? (
            <Pressable
              onPress={() => removeExtra(row)}
              haptic={false}
              minTapTarget={false}
              hitSlop={10}
              accessibilityLabel={t('gymSession.removeExercise', { name: row.name })}
            >
              <Icon name="trash-outline" size={20} color={color.secondaryLabel} />
            </Pressable>
          ) : null}
        </View>

        {st.expanded ? (
          <View style={{ gap: space.md, marginTop: space.lg }}>
            {row.isCardio ? (
              row.schema && row.exerciseId ? (
                <ParameterForm
                  exerciseId={row.exerciseId}
                  schema={row.schema}
                  planned={
                    row.planned.duration_minutes != null ? { duration_minutes: row.planned.duration_minutes } : undefined
                  }
                  onParamsChange={(p) => setParams(row, p)}
                />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  {valueBox({ field: 'duration', rowKey: row.key, index: 0 }, st.duration, t('gymSession.durationLabel', { name: row.name }))}
                  {valueBox(
                    { field: 'distance', rowKey: row.key, index: 0 },
                    st.distance,
                    t('gymSession.distanceLabel', { name: row.name }),
                  )}
                </View>
              )
            ) : (
              <>
                {st.sets.map((s, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                    {/* The design labels each set row in the muted footnote and
                        keeps every value box on one left edge. */}
                    <Text variant="footnote" color={color.secondaryLabel} style={{ minWidth: SET_LABEL_WIDTH }}>
                      {t('gymSession.setLabel', { n: idx + 1 })}
                    </Text>
                    {valueBox({ field: 'reps', rowKey: row.key, index: idx }, s.reps, t('gymSession.setRepsLabel', { n: idx + 1 }))}
                    {valueBox({ field: 'weight', rowKey: row.key, index: idx }, s.weight, t('gymSession.setWeightLabel', { n: idx + 1 }))}
                    <Pressable
                      onPress={() => removeSet(row, idx)}
                      haptic={false}
                      accessibilityLabel={t('gymSession.removeSet', { n: idx + 1 })}
                      style={{ alignItems: 'center' }}
                    >
                      <Icon name="remove-circle-outline" size={20} color={color.secondaryLabel} />
                    </Pressable>
                  </View>
                ))}
                {st.sets.length === 0 ? (
                  <Text variant="footnote" color={color.secondaryLabel}>
                    {t('gymSession.noSets')}
                  </Text>
                ) : null}
                <Button
                  title={t('gymSession.addSet')}
                  variant="tertiary"
                  fullWidth={false}
                  icon="add"
                  onPress={() => addSet(row)}
                  style={{ alignSelf: 'flex-start', backgroundColor: surface.tile }}
                />
                {/* Optional RPE (0 = not set), feeds progression not calories. */}
                <SliderField
                  label={t('gymSession.rpeLabel')}
                  value={st.rpe ?? 0}
                  min={0}
                  max={10}
                  step={1}
                  onValueChange={(n) => setRpe(row, n)}
                  formatValue={(n) => (n === 0 ? t('gymSession.notSet') : t('gymSession.effortValue', { value: n }))}
                />
              </>
            )}
          </View>
        ) : null}
        </Card>
      </Animated.View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Screen
        variant="floating"
        eyebrow={t('gymSession.eyebrow')}
        title={today?.template?.name ?? t('gymSession.defaultTitle')}
        showBack
        footer={
          hasExercises && !dayUnknown && !pad ? (
            <Button
              title={t('gymSession.finish')}
              onPress={() => void finishWorkout(t('gymSession.saved'))}
              loading={saving}
              disabled={saving}
            />
          ) : undefined
        }
      >
        {loading ? (
          <View style={{ gap: space.lg }}>
            <Skeleton width="100%" height={72} rounded={radius.lg} />
            <Skeleton width="100%" height={72} rounded={radius.lg} />
            <Skeleton width="100%" height={72} rounded={radius.lg} />
          </View>
        ) : dayUnknown ? (
          // An unknown day must not read as "Nothing scheduled" — the log-session pattern.
          <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} />
        ) : !hasExercises ? (
          <EmptyState
            icon="barbell"
            title={today?.is_rest_day ? t('gymLog.restDayTitle') : t('gymSession.nothingScheduled')}
            message={t('gymSession.emptyMessage')}
            actionLabel={t('gymSession.addExercise')}
            onAction={() => setPickerVisible(true)}
          />
        ) : (
          <View style={{ gap: space.md }} pointerEvents={saving ? 'none' : 'auto'}>
            {statusFailed ? (
              <LoadFailedNotice message={t('gym.loadFailed')} onRetry={() => void finishWorkout(t('gymSession.saved'))} />
            ) : null}
            <Text variant="footnote" color={color.secondaryLabel}>
              {t('gymSession.tickHint')}
            </Text>
            {rows.map(renderRow)}
            {/* The design's secondary action is a filled grey pill, not an
                outlined one — Button keeps its variants, the fill comes from the
                call site so no other screen's buttons change. */}
            <Button
              title={t('gymSession.addExtra')}
              variant="tertiary"
              icon="add"
              onPress={() => setPickerVisible(true)}
              style={{ backgroundColor: surface.tile }}
            />
          </View>
        )}

        <ExercisePicker
          visible={pickerVisible}
          onClose={() => {
            setPickerVisible(false);
            // Opened to add something, and nothing was: the design clears the sheet and leaves you on the Gym day.
            if (extras.length === 0 && (mode === 'picker' || !hasExercises)) router.replace('/(tabs)/gym');
          }}
          onPick={onPickExtra}
        />

        <BottomSheet visible={confirmMessage !== null} onClose={closeConfirm} title={t('gymSession.alreadyLoggedTitle')}>
          <Text variant="body" color={color.secondaryLabel}>
            {t('gymSession.alreadyLoggedBody')}
          </Text>
          <View style={{ gap: space.sm }}>
            <Button title={t('gymSession.saveAnyway')} onPress={saveAnyway} />
            <Button title={t('common.cancel')} variant="secondary" onPress={closeConfirm} />
          </View>
        </BottomSheet>
      </Screen>

      {pad ? (
        <NumberEntryBar
          label={t(PADS[pad.field].labelKey, { unit: unitFor(pad) })}
          value={entry}
          mode={PADS[pad.field].mode}
          maxLength={PAD_MAX_LENGTH}
          onChange={applyPad}
          onDone={() => setPad(null)}
        />
      ) : null}
    </KeyboardAvoidingView>
  );
}
