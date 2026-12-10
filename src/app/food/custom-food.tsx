// C10 · Custom food form
// name, calories per 100g, protein, carbs, fat, fibre. Save adds it to the
// user's custom food list for reuse. Opened from the Food tab's "no matches" with
// a meal (?slot), Save also logs 100 g of it to that meal.
import { Button } from '@/components/forms/Button';
import { useRef, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams } from 'expo-router';

import { SheetContent } from '@/components/navigation/SheetContent';
import { TextField } from '@/components/forms/TextField';
import { showToast } from '@/components/display/toastStore';
import { Text } from '@/components/primitives/Text';
import { color, space } from '@/lib/design/tokens';
import { logMeal, saveFood } from '@/lib/data';
import { slotFromParam } from '@/lib/data/scan';
import { mealSlotName } from '@/lib/mealSlotName';
import { useUnitPreferences } from '@/lib/settings/store';
import { formatEnergy } from '@/lib/units';
import { entryLimitMessage } from '@/lib/food/entryLimits';
import { figureText, useDetailSubject } from '@/lib/food/detailSubject';
import { customFoodValues, typedNumber, type CustomFoodFields } from '@/lib/food/customFoodValues';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';

// What is typed belongs to the session it was typed in: a new account, or a sign-out,
// starts the form afresh, so nothing typed can be saved to the next account.
export default function CustomFoodScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <CustomFood key={session} />;
}

function CustomFood() {
  const { t } = useTranslation();
  const { slot } = useLocalSearchParams<{ slot?: string }>();
  const energyUnit = useUnitPreferences().energy;
  const [name, setName] = useState('');
  const [macros, setMacros] = useState<CustomFoodFields>({ calories: '', protein: '', carbs: '', fat: '', fibre: '' });

  const set = (key: keyof CustomFoodFields) => (value: string) => setMacros((m) => ({ ...m, [key]: value }));
  // Null while blank or unreadable. A typed 0 is a real value (water, diet drinks), as label scan takes it.
  const calorieNum = typedNumber(macros.calories);
  const caloriesKnown = calorieNum != null && calorieNum >= 0;
  // Inline validation (AUDIT_REPORT.md M8): typed calories must read as a number, 0 or more.
  const calorieError = macros.calories.trim() !== '' && !caloriesKnown ? t('customFood.calorieError') : undefined;
  // A blank protein, carbs or fat is not known, and would save as 0 g nobody measured (row 42).
  const macroBlank = [macros.protein, macros.carbs, macros.fat].some((v) => v.trim() === '');
  const canSave = name.trim().length > 0 && caloriesKnown && !macroBlank;
  // One reason at a time for Save being off: a blank energy first, then the blank macros.
  const neededKey = macros.calories.trim() === '' ? 'customFood.caloriesNeeded' : macroBlank ? 'customFood.macrosNeeded' : null;
  const unknownMark = figureText(null, String);

  // The sheet stays mounted until navigation finishes, so a second tap in that time would
  // save the food, and log it, again.
  const saved = useRef(false);

  const close = () => closeOrFallback('/(tabs)/food');

  // Actually persist the custom food to the saved-foods list (AUDIT_REPORT.md M6):
  // previously this only toasted and discarded the entry.
  const done = () => {
    const food = { name: name.trim(), ...customFoodValues(macros) };
    // Per 100 g, and the meal log is 100 g: over the server's per-entry bound it would be refused.
    const refused = entryLimitMessage(food);
    if (refused) {
      showToast({ message: t(refused), tone: 'error' });
      return;
    }
    if (!canSave || saved.current) return;
    saved.current = true;
    saveFood({ ...food, servingG: 100 });
    if (slot) {
      const meal = slotFromParam(slot);
      logMeal(meal, { ...food, quantityG: 100 }, 'manual');
      // Counted like a log from the detail sheet, so the Food tab drops the chosen meal.
      useDetailSubject.getState().finishDetail();
      showToast({
        message: t('foodLog.addedToMeal', {
          energy: formatEnergy(food.calories, energyUnit),
          slot: mealSlotName(t, meal).toLowerCase(),
        }),
        tone: 'success',
      });
    } else {
      showToast({ message: t('customFood.saved', { name: food.name }), tone: 'success' });
    }
    close();
  };

  return (
    <SheetContent variant="leading" title={t('customFood.title')} onClose={close}>
      <TextField label={t('food.nameField')} value={name} onChangeText={setName} placeholder={t('customFood.namePlaceholder')} />

      <TextField
        label={t('customFood.caloriesLabel')}
        value={macros.calories}
        onChangeText={set('calories')}
        keyboardType="decimal-pad"
        placeholder={t('dashboard.kcal')}
        error={calorieError}
        required
      />

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <TextField label={t('labelScan.protein')} value={macros.protein} onChangeText={set('protein')} keyboardType="decimal-pad" placeholder={unknownMark} required />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label={t('labelScan.carbs')} value={macros.carbs} onChangeText={set('carbs')} keyboardType="decimal-pad" placeholder={unknownMark} required />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <TextField label={t('labelScan.fat')} value={macros.fat} onChangeText={set('fat')} keyboardType="decimal-pad" placeholder={unknownMark} required />
        </View>
        <View style={{ flex: 1 }}>
          <TextField label={t('labelScan.fibre')} value={macros.fibre} onChangeText={set('fibre')} keyboardType="decimal-pad" />
        </View>
      </View>

      {neededKey ? (
        <Text variant="footnote" color={color.secondaryLabel}>
          {t(neededKey)}
        </Text>
      ) : null}

      {/* The design saves with a pill at the end of the sheet, not a header tick.
          It stays disabled until there is a name, calories of 0 or more, and protein, carbs and fat. */}
      <Button title={t('customFood.saveButton')} onPress={done} disabled={!canSave} />
    </SheetContent>
  );
}
