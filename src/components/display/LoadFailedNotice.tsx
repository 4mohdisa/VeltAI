// One honest line for "this read failed".
//
// useHydration reports a real error now, but the fetch layer has no user-facing
// reason to offer — so nothing here invents one. The message prop is required
// and supplied by the caller. design/Lume App.html has no counterpart. Screens
// place it ABOVE whatever the device already had, so local data stays visible and
// is labelled rather than presented as current.
import { ActivityIndicator, View, type ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { color, layout, radius, space, surface, type } from '@/lib/design/tokens';

/** Retry is one line of footnote text; this much above and below makes it a 44 pt touch area with no layout change. */
const RETRY_SLOP = (layout.tapTarget - type.footnote.lineHeight) / 2;

export type LoadFailedNoticeProps = {
  /** Names WHAT failed ("Couldn't load your streak."). Never a reason — the
   *  fetch layer does not supply one. */
  message: string;
  onRetry?: () => void;
  /** The read is running again: a spinner read out as `message` stands in for the alert
   *  icon, and Try again is not offered until it settles. */
  busy?: boolean;
  style?: ViewStyle;
};

export function LoadFailedNotice({ message, onRetry, busy = false, style }: LoadFailedNoticeProps) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole={busy ? undefined : 'alert'}
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          paddingVertical: space.sm,
          paddingHorizontal: space.md,
          borderRadius: radius.md,
          backgroundColor: surface.tile,
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={color.secondaryLabel} accessibilityLabel={message} />
      ) : (
        <Icon name="alert-circle-outline" size={16} color={color.secondaryLabel} />
      )}
      <Text variant="footnote" color={color.secondaryLabel} style={{ flex: 1 }}>
        {message}
      </Text>
      {onRetry && !busy ? (
        <Pressable
          onPress={onRetry}
          haptic={false}
          minTapTarget={false}
          hitSlop={{ top: RETRY_SLOP, bottom: RETRY_SLOP }}
          accessibilityRole="button"
          accessibilityLabel={t('common.tryAgain')}
        >
          <Text variant="footnote" color={color.label}>
            {t('common.tryAgain')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
