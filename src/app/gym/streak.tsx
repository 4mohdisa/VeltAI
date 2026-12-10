// D4 · Streak detail
// Streak counter up top, then longest streak, total sessions and freezes
// available. The design's "next 7 days" list needs per-day log/freeze/scheduled
// suggestions no backend route provides (PHASE2_ROWS.md row 12) — rather than
// inventing them, this screen shows only what the server actually knows. A
// failed read with nothing stored shows the LoadFailedNotice with Retry; a user
// who has never trained sees the empty state instead of a row of zeros. While
// the first read runs with nothing stored, neither shows. While Try again reads,
// the notice stays with a spinner and no Try again, as on Settings. The freezes figure
// opens the freeze sheet; at 0 it says why, and stays tappable so the sheet can
// show the rule.
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { EMPTY_STATE_ICON_SIZE, EmptyState } from '@/components/display/EmptyState';
import { FlameGlyph } from '@/components/display/FlameGlyph';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Stat } from '@/components/display/Stat';
import { StreakCounter } from '@/components/domain/StreakCounter';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { useGym } from '@/lib/data';
import { color, space } from '@/lib/design/tokens';
import { usePushOnce } from '@/lib/nav';

export default function StreakDetailScreen() {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const {
    data: { streak },
    isLoading,
    error,
    refetch,
  } = useGym();
  const hasStreak = streak.longest > 0 || streak.totalGymDays > 0;
  const noFreezes = streak.freezesAvailable === 0;
  const loadFailed = error ? (
    <LoadFailedNotice
      busy={isLoading}
      message={t(isLoading ? 'dashboard.streakLoading' : 'gym.loadFailed')}
      onRetry={refetch}
    />
  ) : null;

  return (
    <Screen variant="floating" title={t('profile.streak')} showBack contentStyle={{ gap: space.xl }}>
      {!hasStreak && loadFailed ? (
        loadFailed
      ) : !hasStreak && isLoading ? null : !hasStreak ? (
        <EmptyState
          icon={<FlameGlyph size={EMPTY_STATE_ICON_SIZE} active={false} tint={color.gray400} />}
          title={t('gymStreak.emptyTitle')}
          message={t('gymStreak.emptyMessage')}
          actionLabel={t('addMenu.logGymSession')}
          onAction={() => pushOnce('/gym/log-session')}
        />
      ) : (
        <>
          {/* A failed read over a stored streak: the numbers stay, labelled as not current. */}
          {loadFailed}
          <Card variant="elevated">
            <StreakCounter days={streak.current} />
          </Card>

          <Card variant="elevated">
            <View style={{ gap: space.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                <Stat value={streak.longest} label={t('profile.longest')} size="small" align="center" />
                <Stat value={streak.totalGymDays} label={t('gymStreak.sessions')} size="small" align="center" />
                <Pressable
                  onPress={() => pushOnce('/gym/freeze')}
                  accessibilityLabel={`${t('profile.freezes')}, ${streak.freezesAvailable}${noFreezes ? `. ${t('gymStreak.noFreezes')}` : ''}`}
                >
                  <Stat value={streak.freezesAvailable} label={t('profile.freezes')} size="small" align="center" />
                </Pressable>
              </View>
              {noFreezes ? (
                <Text variant="caption" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
                  {t('gymStreak.noFreezes')}
                </Text>
              ) : null}
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}
