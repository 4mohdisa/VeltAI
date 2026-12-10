// Row 9 · Thinking of leaving
// The user's own last 30 days from GET /api/retention/summary (counts only), a
// one-choice reason survey sent through POST /api/feedback (the reason key only),
// Keep my plan and Manage subscription. Nothing on this screen is sent to analytics.
import { useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { Skeleton } from '@/components/display/LoadingSkeleton';
import { Stat } from '@/components/display/Stat';
import { showToast } from '@/components/display/toastStore';
import { Button } from '@/components/forms/Button';
import { MultiSelectField } from '@/components/forms/MultiSelectField';
import { Screen } from '@/components/navigation/Screen';
import { Text } from '@/components/primitives/Text';
import { api, type RetentionSummary } from '@/lib/api';
import { isManageSubscriptionAvailable, openManageSubscription } from '@/lib/billing/subscriptionLinks';
import { useApi } from '@/lib/data/gymSchedule';
import { isNumber, withFields } from '@/lib/data/gymShapes';
import { isSaved, readInSession, storeInSession } from '@/lib/data/session';
import { color, space } from '@/lib/design/tokens';
import { formatNumber } from '@/lib/formatting';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';

const LEAVING_REASONS = [
  'too_expensive',
  'not_using',
  'missing_feature',
  'found_other',
  'not_working',
  'other',
] as const;

const isSummary = withFields({
  meals_last_30_days: isNumber,
  workouts_last_30_days: isNumber,
  current_streak_days: isNumber,
});

function Usage({ summary }: { summary: RetentionSummary }) {
  const { t } = useTranslation();
  const { meals_last_30_days: meals, workouts_last_30_days: workouts, current_streak_days: streak } = summary;
  if (meals + workouts + streak === 0) {
    return (
      <EmptyState
        icon="calendar-outline"
        title={t('subscription.leaving.emptyTitle')}
        message={t('subscription.leaving.emptyBody')}
      />
    );
  }
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Stat size="medium" value={formatNumber(meals)} label={t('subscription.leaving.meals')} />
      <Stat size="medium" value={formatNumber(workouts)} label={t('subscription.leaving.workouts')} />
      <Stat size="medium" value={formatNumber(streak)} label={t('subscription.leaving.streak')} />
    </View>
  );
}

// The reason chosen and sent belongs to the session it was chosen in: a new one starts
// afresh, and a reply that comes after it counts for nothing.
export default function LeavingScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <Leaving key={session} />;
}

function Leaving() {
  const { t } = useTranslation();
  const { data, loading, isError, refetch } = useApi<RetentionSummary | null>(
    () => api.retention.summary(),
    null,
    [],
    isSummary,
  );
  const [reason, setReason] = useState('');
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'sent'>('idle');

  // `sending` shows on the next render only, so a second tap in the same frame would post
  // the reason again. The screen is keyed by session, so it starts clear.
  const sendingRef = useRef(false);
  // The reason key only: no free text, so nothing the user typed leaves the device.
  const sendReason = async () => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSendState('sending');
    try {
      const request = api.feedback.post({ category: 'account', message: `leaving_reason:${reason}` });
      await storeInSession(readInSession(request, isSaved), () => {
        setSendState('sent');
        showToast({ message: t('subscription.leaving.sent'), tone: 'success' });
      });
    } catch {
      setSendState('idle');
      showToast({ message: t('subscription.leaving.sendFailed'), tone: 'error' });
    } finally {
      sendingRef.current = false;
    }
  };

  // One at a time, as on Subscription: a second tap before Apple's page opens would open it again.
  const [onceForManage] = useState(() => ownerGuard(queueSession));
  const openSubscriptions = () =>
    onceForManage(queueSession(), async (isCurrent) => {
      const opened = await openManageSubscription();
      if (!opened && isCurrent()) showToast({ message: t('profile.manageSubscriptionFailed'), tone: 'error' });
    });

  return (
    <Screen
      variant="floating"
      eyebrow={t('subscription.eyebrow')}
      title={t('subscription.leaving.title')}
      showBack
      contentStyle={{ gap: space.xl }}
      footer={
        <View style={{ gap: space.sm }}>
          {/* Opened with nothing behind it (a link, a restored app), Keep my plan still leaves. */}
          <Button title={t('subscription.leaving.keepPlan')} onPress={() => closeOrFallback('/profile')} />
          {isManageSubscriptionAvailable() ? (
            <Button title={t('subscription.manage')} variant="tertiary" onPress={() => void openSubscriptions()} />
          ) : null}
        </View>
      }
    >
      <Card variant="elevated">
        <View style={{ gap: space.lg }}>
          <Text variant="title3" color={color.label}>
            {t('subscription.leaving.usageTitle')}
          </Text>
          {loading ? (
            <View testID="leaving-loading" style={{ gap: space.sm }}>
              <Skeleton width="55%" height={18} />
              <Skeleton width="80%" height={14} />
            </View>
          ) : isError || !data ? (
            <ErrorState onRetry={refetch} retryLabel={t('subscription.leaving.tryAgain')} />
          ) : (
            <Usage summary={data} />
          )}
        </View>
      </Card>
      <MultiSelectField
        label={t('subscription.leaving.reasonLabel')}
        options={LEAVING_REASONS.map((value) => ({ value, label: t(`subscription.leaving.reasons.${value}`) }))}
        selected={reason ? [reason] : []}
        // One choice: keep only the chip just tapped, or none when it is tapped again.
        onChange={(next) => setReason(next.find((v) => v !== reason) ?? '')}
      />
      <Button
        title={t('subscription.leaving.send')}
        variant="secondary"
        disabled={!reason || sendState === 'sent'}
        loading={sendState === 'sending'}
        onPress={() => void sendReason()}
      />
    </Screen>
  );
}
