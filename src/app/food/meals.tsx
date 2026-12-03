// My Meals: saved meals and recipes under a [My Meals][Recipes] segmented
// control. Reached only from the new-recipe fallback replace('/food/meals')
// in src/app/food/new-recipe.tsx.
// Search stays in the food tab's search bar (not duplicated here), so this screen
// is just the two saved-item lists. Top-right [+] and the Recipes empty-state
// action both push /food/new-recipe. Registered implicitly by expo-router (a
// default card screen — no _layout entry needed).
import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { track } from '@/lib/analytics';
import { navigate } from '@/lib/nav';

import { Screen } from '@/components/navigation/Screen';
import { SegmentedField } from '@/components/forms';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { SavedMealsList } from '@/components/food/SavedMealsList';
import { RecipesList } from '@/components/food/RecipesList';
import { color, layout, radius, shadow, surface } from '@/lib/design/tokens';

type Segment = 'meals' | 'recipes';

export default function MealsScreen() {
  const { t } = useTranslation();
  // Feature entered — one mount event per major surface, so "which features
  // does anyone actually open?" is answerable without a per-screen scheme.
  useEffect(() => track('feature_used', { name: 'saved_meals' }), []);

  const [segment, setSegment] = useState<Segment>('meals');
  // One push per visit: a quick second tap would open the new recipe screen twice. Coming
  // back to My Meals arms it again.
  const opening = useRef(false);
  useFocusEffect(
    useCallback(() => {
      opening.current = false;
    }, []),
  );
  const goNew = () => {
    if (opening.current) return;
    opening.current = true;
    navigate('/food/new-recipe');
  };

  return (
    <Screen
      title={t('meals.title')}
      variant="floating"
      eyebrow={t('food.title')}
      showBack
      headerRight={
        // Floating variant: the control sits over the scroll, so it needs its own
        // circular surface to stay legible as content passes under it.
        <Pressable onPress={goNew} accessibilityLabel={t('meals.newRecipeLabel')} minTapTarget={false}>
          <View
            style={{
              width: layout.tapTarget,
              height: layout.tapTarget,
              borderRadius: radius.full,
              backgroundColor: surface.card,
              alignItems: 'center',
              justifyContent: 'center',
              ...shadow.sm,
            }}
          >
            <Icon name="add" size={22} color={color.label} />
          </View>
        </Pressable>
      }
    >
      <SegmentedField<Segment>
        value={segment}
        onChange={setSegment}
        options={[
          { label: t('meals.title'), value: 'meals' },
          { label: t('meals.recipes'), value: 'recipes' },
        ]}
        variant="inset"
      />
      {segment === 'meals' ? <SavedMealsList /> : <RecipesList onNew={goNew} />}
    </Screen>
  );
}
