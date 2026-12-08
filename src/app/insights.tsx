// AI hub screen — a full-screen push route (auto-registered by expo-router).
// Top: the learned brain profile, then a standalone "Ask Lume" entry, then the
// combined insights + anomalies feed (newest first). The brain is read here once, for
// the card and the feed's empty state. A failed read shows the shared error state with
// Retry, and one for both when both failed; an empty one, the not-enough-data /
// no-insights state.
import { useCallback, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useFocusEffect, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Card } from '@/components/display/Card';
import { EmptyState, ErrorState, Skeleton } from '@/components/display';
import { Icon } from '@/components/primitives/Icon';
import { Text } from '@/components/primitives/Text';
import { BrainProfileCard, InsightCard, AnomalyCard } from '@/components/ai';
import { useInsights, useBrainProfile } from '@/lib/data/aiBrain';
import { hasAiConsent } from '@/lib/ai/consent';
import { aiConsentHref, replace, usePushOnce } from '@/lib/nav';
import { queueAccount, subscribe } from '@/lib/offline/queue';
import { color, space, radius, categoryAccent } from '@/lib/design/tokens';
import type { AIAnomaly, AIInsight } from '@/lib/types';

type FeedItem =
  | { kind: 'insight'; item: AIInsight }
  | { kind: 'anomaly'; item: AIAnomaly };

// 5.1.2(i): the feed's GET can trigger AI generation server-side, so the
// inner screen (whose hooks fetch on mount) renders only after AI consent.
// Without it the consent screen replaces this one, so Decline returns to the
// previous screen rather than to an empty insights screen, and Allow lands back
// here through the consent screen's `from`. Asked again when the account changes and on
// every return to the screen, but only while it is in front: replace acts on the screen
// that is, and a sign-out opens its own.
export default function InsightsScreen() {
  const { t } = useTranslation();
  const [granted, setGranted] = useState(false);
  const [isSignedOut, setIsSignedOut] = useState(false);
  const account = useSyncExternalStore(subscribe, queueAccount);
  const [askedAs, setAskedAs] = useState(account);
  if (askedAs !== account) {
    setAskedAs(account);
    setGranted(false);
    setIsSignedOut(account === undefined);
  }
  useFocusEffect(
    useCallback(() => {
      if (isSignedOut) return;
      let active = true;
      void hasAiConsent().then((ok) => {
        // Read here so the React Compiler makes a new effect, and a new ask, per account.
        if (!active || queueAccount() !== account) return;
        setGranted(ok);
        if (!ok) replace(aiConsentHref('/insights'));
      });
      return () => {
        active = false;
      };
    }, [account, isSignedOut]),
  );
  if (!granted) {
    return (
      <Screen variant="floating" eyebrow={t('insights.eyebrow')} title={t('insights.title')} showBack scroll>
        {null}
      </Screen>
    );
  }
  return <InsightsInner />;
}

function InsightsInner() {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  // Both Ask Lume entries open one screen, so a quick second tap on either opens nothing more.
  const askLume = () => pushOnce('/ai-query' as Href);
  const { insights, anomalies, loading, isError, dismiss, refetch } = useInsights();
  const brain = useBrainProfile();
  const isBrainFailed = brain.isError && !brain.loading;
  const isAllFailed = isBrainFailed && isError && !loading;

  // One tagged, newest-first list so insights and anomalies interleave by time.
  const feed: FeedItem[] = [
    ...insights.map((item): FeedItem => ({ kind: 'insight', item })),
    ...anomalies.map((item): FeedItem => ({ kind: 'anomaly', item })),
  ].sort((a, b) => new Date(b.item.created_at).getTime() - new Date(a.item.created_at).getTime());

  const retry = () => {
    refetch();
    if (isBrainFailed) brain.refetch();
  };

  const isEmpty = !loading && insights.length === 0 && anomalies.length === 0;
  const isLearning = brain.notEnoughData && !brain.isError;
  // Which empty state to show is not known until the brain's first read is over.
  const isFeedLoading = loading || (isEmpty && !isError && isLearning && brain.loading);

  return (
    <Screen variant="floating" eyebrow={t('insights.eyebrow')} title={t('insights.title')} showBack scroll contentStyle={{ gap: space.xl }}>
      {isAllFailed ? null : (
        <BrainProfileCard brain={brain} onAskLume={askLume} />
      )}

      {/* Standalone Ask Lume entry — always visible above the feed. */}
      <Card variant="elevated" onPress={askLume} accessibilityLabel={t('insights.askLume')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Icon name="sparkles" size={24} color={categoryAccent.ai} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyBold" color={color.label}>
              {t('insights.askLume')}
            </Text>
            <Text variant="footnote" color={color.secondaryLabel}>
              {t('insights.askLumeHint')}
            </Text>
          </View>
          <Icon name="chevron-forward" size={14} color={color.tertiaryLabel} />
        </View>
      </Card>

      {/* Feed area: loading → skeletons; failed → error with Retry; empty →
          learning / no-insights state. */}
      {isFeedLoading ? (
        <View style={{ gap: space.md }}>
          <Skeleton height={96} rounded={radius.xl} />
          <Skeleton height={96} rounded={radius.xl} />
          <Skeleton height={96} rounded={radius.xl} />
        </View>
      ) : isError ? (
        <ErrorState onRetry={retry} />
      ) : isEmpty ? (
        isLearning ? (
          <EmptyState
            icon="sparkles-outline"
            title={t('insights.learningTitle')}
            message={t('insights.learningMessage')}
          />
        ) : (
          <EmptyState
            icon="bulb"
            title={t('insights.emptyTitle')}
            message={t('insights.emptyMessage')}
          />
        )
      ) : (
        <View style={{ gap: space.sm }}>
          {feed.map((entry, index) =>
            entry.kind === 'insight' ? (
              <InsightCard
                key={entry.item.id}
                insight={entry.item}
                onDismiss={(id: string) => dismiss(id, 'insight')}
                index={index}
              />
            ) : (
              <AnomalyCard
                key={entry.item.id}
                anomaly={entry.item}
                onDismiss={(id: string) => dismiss(id, 'anomaly')}
              />
            ),
          )}
        </View>
      )}
    </Screen>
  );
}
