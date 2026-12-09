// MultiSelectField — wrapping row of selectable pill chips. Unselected = grey
// fill + grey text; selected = solid black + white text (the Cal AI chip motif).
// Monochrome, no borders.
import { View } from 'react-native';

import { FieldShell, type FieldShellProps } from './FieldShell';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { color, layout, radius, space, surface } from '@/lib/design/tokens';

export type ChipOption = { label: string; value: string };

export type MultiSelectFieldProps = FieldShellProps & {
  options: ChipOption[];
  selected: string[];
  /** The next selection, built from `selected` as last drawn, and the value tapped. A second
   *  tap can land before the next draw, so a caller that must not lose one rebuilds from its
   *  own current list with toggleValue. */
  onChange: (selected: string[], tapped: string) => void;
  testID?: string;
};

/** `list` with `value` taken out if it is in, added at the end if not. */
export const toggleValue = <T extends string>(list: readonly T[], value: T): T[] =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function MultiSelectField({
  options,
  selected,
  onChange,
  label,
  helper,
  error,
  required,
  disabled,
  testID,
}: MultiSelectFieldProps) {
  return (
    <FieldShell label={label} helper={helper} error={error} required={required} disabled={disabled}>
      <View testID={testID} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {options.map((opt) => {
          const isSelected = selected.includes(opt.value);
          return (
            <Pressable
              key={opt.value}
              disabled={disabled}
              minTapTarget={false}
              haptic={false}
              onPress={() => onChange(toggleValue(selected, opt.value), opt.value)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={opt.label}
              style={{
                paddingVertical: space.md,
                paddingHorizontal: space.xl,
                borderRadius: radius.pill,
                minHeight: layout.tapTarget,
                justifyContent: 'center',
                backgroundColor: isSelected ? color.black : surface.card,
              }}
            >
              <Text variant="bodyMedium" color={isSelected ? color.white : color.gray700}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </FieldShell>
  );
}
