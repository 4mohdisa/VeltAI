// E8 · Preferences — units, then diet and cuisine
// A Metric/Imperial quick-toggle sets all four dimensions at once; the per-
// dimension segmented controls below let the user mix (e.g. metric but lb).
// Everything reads/writes the settings store, which the rest of the app uses at
// the display boundary. Every string on this screen goes through t() with en,
// es and fr text.
import { useRef, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import { SettingsList } from '@/components/display/SettingsList';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { showToast } from '@/components/display/toastStore';
import { Button, MultiSelectField, toggleValue } from '@/components/forms';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { Text } from '@/components/primitives/Text';
import { CUISINE_OPTIONS } from '@/components/onboarding/cuisines';
import { OptionCard } from '@/components/onboarding/OptionCard';
import { DIETARY, nextDietary } from '@/components/onboarding/dietary';
import { saveFoodPreferences, useFoodPreferences } from '@/lib/data';
import { color, space } from '@/lib/design/tokens';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';
import type { CuisineType, DietaryRequirement } from '@/lib/types';
import { UNIT_OPTIONS, systemOf, type UnitDimension } from '@/lib/units';

type FoodField = 'dietary' | 'cuisines';

const DIMENSIONS: { key: UnitDimension; labelKey: string }[] = [
  { key: 'weight', labelKey: 'preferences.bodyWeight' },
  { key: 'height', labelKey: 'preferences.height' },
  { key: 'mass', labelKey: 'preferences.foodQuantities' },
  { key: 'energy', labelKey: 'preferences.energy' },
];

// An open diet or cuisine sheet belongs to the session it was opened in: a new one starts afresh.
export default function PreferencesScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <Preferences key={session} />;
}

function Preferences() {
  const { t } = useTranslation();
  const units = useSettingsStore((s) => s.units);
  const setSystem = useSettingsStore((s) => s.setSystem);
  const setUnit = useSettingsStore((s) => s.setUnit);
  const system = systemOf(units);

  const food = useFoodPreferences();
  // A fresh object per opened sheet, so a save closes only the sheet it was made in.
  const [editing, setEditing] = useState<{ field: FoodField } | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const canEdit = !food.isLoading && !food.error;

  const labelOf = (field: FoodField, value: string) =>
    t(field === 'dietary' ? `onboarding.dietary.options.${value}` : `onboarding.cuisine.options.${value}`);
  const summary = (field: FoodField) => {
    // Held values stay through a read, including a retry; "Loading…" only when nothing is held.
    const values = field === 'dietary' ? food.data.dietary : food.data.cuisines;
    if (values.length) return values.map((v) => labelOf(field, v)).join(', ');
    if (food.isLoading) return t('preferences.food.loading');
    // A failed read with nothing held is unknown, not "Not set"; the notice above says why.
    return food.error ? '—' : t('preferences.food.notSet');
  };
  const open = (field: FoodField) => {
    setDraft(field === 'dietary' ? food.data.dietary : food.data.cuisines);
    setEditing({ field });
  };
  // `saving` shows on the next render only, so a second tap in the same frame would send
  // the save again and show a second toast. The screen is keyed by session, so a save
  // left over from the last session never holds up this one.
  const sending = useRef(false);
  const save = async () => {
    if (sending.current) return;
    sending.current = true;
    const sheet = editing;
    setSaving(true);
    try {
      const isSaved = await saveFoodPreferences(
        sheet?.field === 'dietary' ? { dietary: draft as DietaryRequirement[] } : { cuisines: draft as CuisineType[] },
      );
      if (!isSaved) return;
      showToast({ message: t('preferences.food.saved'), tone: 'success' });
      setEditing((current) => (current === sheet ? null : current));
    } catch {
      showToast({ message: t('preferences.food.saveFailed'), tone: 'error' });
    } finally {
      sending.current = false;
      setSaving(false);
    }
  };
  // While a save runs the sheet holds still: a change made now would not be sent, and the
  // sheet closing on success would drop it.
  // Both pickers build from the list as it is at the tap, not at the last draw: a second tap
  // before the sheet draws again would start from the old list and undo the first.
  const toggleCuisine = (value: CuisineType) => {
    if (saving) return;
    setDraft((picked) => toggleValue(picked, value));
  };
  const toggleDiet = (value: string) => setDraft((picked) => nextDietary(picked, toggleValue(picked, value)));

  return (
    <Screen variant="floating" eyebrow={t('settings.preferencesEyebrow')} title={t('preferences.title')} showBack contentStyle={{ gap: 18 }}>
      <View style={{ gap: space.sm }}>
        <SegmentedField
          variant="inset"
          label={t('preferences.measurementSystem')}
          value={system}
          onChange={(v) => setSystem(v as 'metric' | 'imperial')}
          options={[
            { label: t('preferences.metric'), value: 'metric' },
            { label: t('preferences.imperial'), value: 'imperial' },
          ]}
        />
        <Text variant="footnote" color={color.secondaryLabel}>
          {system === 'custom' ? t('preferences.customHint') : t('preferences.systemHint')}
        </Text>
      </View>

      {DIMENSIONS.map((d) => (
        <SegmentedField
          key={d.key}
          variant="inset"
          label={t(d.labelKey)}
          value={units[d.key]}
          onChange={(v) => setUnit(d.key, v)}
          options={UNIT_OPTIONS[d.key]}
        />
      ))}

      {/* Try again says it is reading: the notice leaves until the retry settles. */}
      {food.error && !food.isLoading ? <LoadFailedNotice message={t('preferences.food.loadFailed')} onRetry={food.refetch} /> : null}
      <SettingsList
        title={t('preferences.food.title')}
        rows={(['dietary', 'cuisines'] as const).map((field) => ({
          icon: field === 'dietary' ? 'leaf-outline' : 'restaurant-outline',
          label: t(`preferences.food.${field}`),
          value: summary(field),
          onPress: canEdit ? () => open(field) : undefined,
        }))}
      />

      <BottomSheet
        visible={editing !== null}
        onClose={() => {
          if (!saving) setEditing(null);
        }}
        title={editing ? t(`preferences.food.${editing.field}`) : undefined}
      >
        <View style={{ gap: space.lg }}>
          {editing?.field === 'dietary' ? (
            <MultiSelectField
              options={DIETARY.map((value) => ({ label: labelOf('dietary', value), value }))}
              selected={draft}
              disabled={saving}
              onChange={(_next, tapped) => toggleDiet(tapped)}
            />
          ) : (
            // The onboarding step's two-column grid of clay image cards (row 36).
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
              {CUISINE_OPTIONS.map((o) => (
                <View key={o.value} style={{ width: '47%', flexGrow: 1 }}>
                  <OptionCard
                    image={o.image}
                    label={labelOf('cuisines', o.value)}
                    selected={draft.includes(o.value)}
                    onPress={() => toggleCuisine(o.value)}
                  />
                </View>
              ))}
            </View>
          )}
          <Button
            title={t('common.save')}
            onPress={() => void save()}
            loading={saving}
            disabled={editing?.field === 'cuisines' && draft.length === 0}
          />
        </View>
      </BottomSheet>
    </Screen>
  );
}
