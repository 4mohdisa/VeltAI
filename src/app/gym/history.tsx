// D6 · Gym session history
// Reverse-chronological list of past sessions: date, duration, effort, notes, and
// Strava's official Powered by Strava logo on a session imported from Strava (BRAND_ASSETS.md).
// No XP, no verification, no photo — gym logging is a single tap. Each day is named
// against today as the screen draws, so a list left open past midnight stays right.
import { View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/primitives/Icon';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { Text } from '@/components/primitives/Text';
import { color, layout, space } from '@/lib/design/tokens';
import { formatDuration, formatRelativeDate } from '@/lib/formatting';
import { useGym } from '@/lib/data';
import { fromIso } from '@/lib/date/localDate';
import { useLocalDay } from '@/lib/data/useLocalDay';

/** Strava's Powered by Strava logo, from its official file. The artwork is 365 by 37, so the
 *  width follows the height and it is never stretched; no token is a logo height. */
const POWERED_BY_STRAVA = require('../../../assets/brand/strava/api_logo_pwrdBy_strava_horiz_orange.svg');
const POWERED_BY_STRAVA_HEIGHT = 16;
const POWERED_BY_STRAVA_WIDTH = (POWERED_BY_STRAVA_HEIGHT * 365) / 37;

export default function GymHistoryScreen() {
  const { t } = useTranslation();
  const {
    data: { sessions },
    isLoading: loading,
    error,
    refetch,
  } = useGym();
  const now = fromIso(useLocalDay());

  return (
    <Screen variant="floating" title={t('gym.sessionHistory')} showBack backLabel={t('gym.title')} contentStyle={{ gap: space.xl }}>
      {/* A read again over sessions already held keeps them on screen. */}
      {loading && sessions.length === 0 ? (
        <SkeletonList rows={4} />
      ) : error && sessions.length === 0 ? (
        <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} />
      ) : sessions.length === 0 ? (
        <EmptyState
          icon="dumbbell"
          title={t('dashboard.trainingNoSessionsTitle')}
          message={t('gymHistory.emptyMessage')}
        />
      ) : (
        <>
          {/* A failed read over sessions already held: they stay, labelled as not current. */}
          {!loading && error ? <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} /> : null}
          <Card variant="elevated" padded={false}>
          {sessions.map((session, i) => (
          <View
            key={session.id}
            style={{
              gap: space.xs,
              padding: space.lg,
              borderTopWidth: i === 0 ? 0 : layout.hairline,
              borderTopColor: color.light1,
            }}
          >
            <Text variant="bodyBold" color={color.black}>
              {session.day ? formatRelativeDate(fromIso(session.day), now) : session.date}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name="time-outline" size={14} color={color.gray500} />
              <Text variant="footnote" color={color.gray500}>
                {session.durationMin != null ? formatDuration(session.durationMin) : t('gymHistory.durationNotRecorded')}
                {session.effort != null ? ` · ${t('gymHistory.effort', { value: session.effort })}` : ''}
              </Text>
            </View>
            {session.notes ? (
              <Text variant="footnote" color={color.label}>
                {session.notes}
              </Text>
            ) : null}
            {session.strava ? (
              <Image
                source={POWERED_BY_STRAVA}
                contentFit="contain"
                accessible
                accessibilityRole="image"
                accessibilityLabel={t('gymHistory.poweredByStrava')}
                style={{ height: POWERED_BY_STRAVA_HEIGHT, width: POWERED_BY_STRAVA_WIDTH }}
              />
            ) : null}
          </View>
          ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
