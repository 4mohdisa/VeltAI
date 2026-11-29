// Row 14a · My feedback: the messages and ratings the user has sent, newest first.
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/display/Card';
import { EmptyState } from '@/components/display/EmptyState';
import { ErrorState } from '@/components/display/ErrorState';
import { SkeletonList } from '@/components/display/LoadingSkeleton';
import { Text } from '@/components/primitives/Text';
import type { FeedbackItem } from '@/lib/api';
import { color, space } from '@/lib/design/tokens';
import { FEEDBACK_CATEGORY_KEY } from '@/lib/feedback/copy';
import { FEATURE_KEYS } from '@/lib/feedback/features';
import { formatRelativeDate } from '@/lib/formatting';

/** The thinking of leaving screen stores its reason key this way; it is not a written message. */
const LEAVING_REASON_PREFIX = 'leaving_reason:';

const isWritten = (item: FeedbackItem) => item.kind !== 'message' || !item.message.startsWith(LEAVING_REASON_PREFIX);

function Entry({ item }: { item: FeedbackItem }) {
  const { t } = useTranslation();
  const known = item.kind === 'feature_rating' ? FEATURE_KEYS.find((key) => key === item.feature) : undefined;
  const title =
    item.kind === 'message'
      ? t(FEEDBACK_CATEGORY_KEY[item.category])
      : `${known ? t(`feedback.features.${known}`) : item.feature} · ${t(`feedback.rating.${item.rating}`)}`;
  return (
    <Card variant="elevated">
      <View accessible style={{ gap: space.xs }}>
        <Text variant="bodyMedium" color={color.label}>
          {title}
        </Text>
        {item.message ? (
          <Text variant="callout" color={color.label}>
            {item.message}
          </Text>
        ) : null}
        <Text variant="footnote" color={color.secondaryLabel}>
          {formatRelativeDate(new Date(item.created_at))}
        </Text>
      </View>
    </Card>
  );
}

export function MyFeedback({
  items,
  loading,
  isError,
  onRetry,
}: {
  items: FeedbackItem[];
  loading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation();
  const written = items.filter(isWritten);
  return (
    <View style={{ gap: space.md }}>
      <Text variant="title3" color={color.label} accessibilityRole="header">
        {t('feedback.mine.title')}
      </Text>
      {loading ? (
        <View testID="my-feedback-loading">
          <SkeletonList rows={3} />
        </View>
      ) : isError ? (
        <ErrorState message={t('feedback.mine.error')} onRetry={onRetry} />
      ) : written.length === 0 ? (
        <EmptyState
          icon="bubble.left"
          title={t('feedback.mine.emptyTitle')}
          message={t('feedback.mine.emptyBody')}
        />
      ) : (
        written.map((item) => <Entry key={item.id} item={item} />)
      )}
    </View>
  );
}
