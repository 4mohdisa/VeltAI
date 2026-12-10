// D5 · Apply streak freeze
// Confirmation sheet: "Use 1 of your X freezes for [date]?" X-left dismisses,
// tick-right applies. Freezes protect a day from breaking the streak. A failed
// read shows the LoadFailedNotice with Retry, above the stored streak if there is
// one; with no streak to protect yet, an empty state points to logging a session instead. At 0
// freezes Done is off, and so it is unless the last workout was yesterday: the server
// refuses a day already trained or a broken streak. A caption says which.
import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { SheetContent } from '@/components/navigation/SheetContent';
import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { Icon } from '@/components/primitives/Icon';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { color, space } from '@/lib/design/tokens';
import { closeOrFallback } from '@/lib/nav';
import { useGym, applyFreeze } from '@/lib/data';
import { addDays } from '@/lib/date/localDate';
import { useLocalDay } from '@/lib/data/useLocalDay';
import { queueSession } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';

export default function FreezeScreen() {
  const { t } = useTranslation();
  const {
    data: { streak },
    isLoading,
    error,
    refetch,
  } = useGym();
  const today = useLocalDay();
  const hasStreak = streak.longest > 0 || streak.totalGymDays > 0;
  // Why Done is off, if it is: no freeze left, or the last workout was not yesterday.
  const reason =
    streak.freezesAvailable === 0
      ? t('gymStreak.noFreezes')
      : streak.lastGymDate !== addDays(today, -1)
        ? t('gym.freeze.notYesterday')
        : null;
  // The server freezes TODAY and nothing else: POST /api/gym/streak/freeze takes
  // no date, and sets last_freeze_date = today (backend/internal/gym/gym.go).
  // This sheet used to default to tomorrow, and to pass through an `offset` from
  // the streak screen's 7-day list — both wrote a local freeze on a day the
  // server never froze, so the calendar drew a freeze that no server row backed.
  const close = () => closeOrFallback('/(tabs)/gym');
  // One freeze request at a time: a second tap while the first runs spends nothing.
  const [oncePerFreeze] = useState(() => ownerGuard(queueSession));
  const freeze = () =>
    oncePerFreeze(queueSession(), async (isCurrent) => {
      try {
        await applyFreeze();
      } catch {
        if (isCurrent()) showToast({ message: t('gym.freeze.failed'), tone: 'error' });
        return;
      }
      if (!isCurrent()) return;
      showToast({ message: t('gym.freeze.applied'), tone: 'success' });
      close();
    });

  return (
    <SheetContent
      title={t('gym.freeze.title')}
      onClose={close}
      onDone={() => void freeze()}
      doneDisabled={!hasStreak || reason !== null}
    >
      {isLoading && !hasStreak ? null : error && !hasStreak ? (
        <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} />
      ) : !hasStreak ? (
        <EmptyState
          icon="snow"
          title={t('gymFreeze.emptyTitle')}
          message={t('gymFreeze.emptyMessage')}
          actionLabel={t('addMenu.logGymSession')}
          onAction={() => router.replace('/gym/log-session')}
        />
      ) : (
        <>
          {/* A failed read over a stored streak: the figures stay, labelled as not current. */}
          {!isLoading && error ? <LoadFailedNotice message={t('gym.loadFailed')} onRetry={refetch} /> : null}
          <Card>
            <View style={{ alignItems: 'center', gap: space.sm, paddingVertical: space.md }}>
              <Icon name="snow" size={44} color={color.gray500} />
              <Text variant="title3" color={color.black} style={{ textAlign: 'center' }}>
                {streak.freezesAvailable === 0
                  ? t('gym.freeze.noneLeft')
                  : t('gym.freeze.confirm', { count: streak.freezesAvailable })}
              </Text>
              <Text variant="callout" color={color.gray500} style={{ textAlign: 'center' }}>
                {t('gym.freeze.explainer', { days: streak.current })}
              </Text>
              {reason ? (
                <Text variant="caption" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
                  {reason}
                </Text>
              ) : null}
            </View>
          </Card>
        </>
      )}
    </SheetContent>
  );
}
