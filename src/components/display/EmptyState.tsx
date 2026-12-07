// EmptyState (F7) — icon + one line + an optional suggested action. Used for any
// list with no data yet. Never leave a blank screen. `icon` is an icon name, or
// a drawn glyph (the streak flame) shown in its place.
import type { ReactElement } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/primitives/Icon';

import { Button } from '@/components/forms/Button';
import { Text } from '@/components/primitives/Text';
import { color, space } from '@/lib/design/tokens';

/** Size of the icon, for a caller that passes its own glyph. */
export const EMPTY_STATE_ICON_SIZE = 40;

export type EmptyStateProps = {
  icon?: string | ReactElement;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
};

export function EmptyState({
  icon = 'sparkles-outline',
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
  return (
    <View
      testID={testID}
      style={{ alignItems: 'center', justifyContent: 'center', padding: space['2xl'], gap: space.md }}
    >
      {typeof icon === 'string' ? <Icon name={icon} size={EMPTY_STATE_ICON_SIZE} color={color.gray400} /> : icon}
      <Text variant="title3" color={color.black} style={{ textAlign: 'center' }}>
        {title}
      </Text>
      {message ? (
        <Text variant="callout" color={color.gray500} style={{ textAlign: 'center' }}>
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ marginTop: space.sm }}>
          <Button title={actionLabel} onPress={onAction} variant="secondary" fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}
