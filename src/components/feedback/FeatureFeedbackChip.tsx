// Row 14a · A one-line "was this useful?" chip shown after a feature is used.
// It renders only when the throttle allows a prompt for this feature. Showing
// it is the prompt, so that is when it is recorded, answered or not. An answer,
// the close control or a new action hides it. A failed save is dropped: it
// never blocks the answer. A rating that failed to send gives its prompt back,
// so the user can try again.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { color, radius, space, surface } from '@/lib/design/tokens';
import type { FeatureRating } from '@/lib/feedback/features';
import { isRecentUse, type FeatureUse } from '@/lib/feedback/featureUse';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { canPromptFeature, clampToNow, recordPrompt, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { useSettingsStore } from '@/lib/settings/store';

export function FeatureFeedbackChip({
  use,
  duringAction,
  onRate,
}: {
  use: FeatureUse;
  duringAction: boolean;
  onRate: (rating: FeatureRating) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const prompted = useRef<{ before: FeedbackPromptState; at: number } | null>(null);
  const sendingRef = useRef(false);
  const askForFeedback = useSettingsStore((s) => s.askForFeedback);
  const dontAskAgain = useSettingsStore((s) => s.dontAskAgain);
  const blockedByUser = !askForFeedback || dontAskAgain.includes(use.feature);
  if (shown && (duringAction || blockedByUser)) setShown(false);

  useEffect(() => {
    let alive = true;
    void loadFeedbackPromptState().then((loaded) => {
      const now = Date.now();
      if (!alive || !isRecentUse(use, now) || !canPromptFeature(loaded, use.feature, now, duringAction, { askForFeedback, dontAskAgain }).allowed) return;
      setShown(true);
      prompted.current = { before: loaded, at: now };
      saveFeedbackPromptState(clampToNow(recordPrompt(loaded, use.feature, now), now)).catch(() => undefined);
    });
    return () => {
      alive = false;
    };
  }, [use, duringAction, askForFeedback, dontAskAgain]);

  if (!shown) return null;

  const releasePrompt = async () => {
    if (!prompted.current) return;
    const { before, at } = prompted.current;
    const stored = await loadFeedbackPromptState();
    if (stored.lastPromptAt !== at || stored.lastPromptByFeature[use.feature] !== at) return;
    const { lastPromptAt, lastPromptByFeature } = clampToNow(before, at);
    await saveFeedbackPromptState({ ...stored, lastPromptAt, lastPromptByFeature });
  };

  // `shown` hides the chip on the next render only, so a second thumb tap in the same
  // frame would post the rating again and show a second toast.
  const rate = async (rating: FeatureRating) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setShown(false);
    try {
      const isSent = await onRate(rating).catch(() => true);
      if (!isSent) await releasePrompt().catch(() => undefined);
    } finally {
      sendingRef.current = false;
    }
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        alignSelf: 'flex-start',
        backgroundColor: surface.card,
        borderRadius: radius.pill,
        paddingLeft: space.md,
      }}
    >
      <Text variant="footnote" color={color.label} style={{ flexShrink: 1 }}>
        {`${t(`feedback.features.${use.feature}`)} · ${t('feedback.chip.question')}`}
      </Text>
      <Pressable accessibilityLabel={t('feedback.chip.thumbsUp')} onPress={() => void rate('up')} style={{ alignItems: 'center' }}>
        <Icon name="hand.thumbsup" size={18} color={color.label} />
      </Pressable>
      <Pressable accessibilityLabel={t('feedback.chip.thumbsDown')} onPress={() => void rate('down')} style={{ alignItems: 'center' }}>
        <Icon name="hand.thumbsdown" size={18} color={color.label} />
      </Pressable>
      <Pressable accessibilityLabel={t('feedback.chip.dismiss')} onPress={() => setShown(false)} haptic={false} style={{ alignItems: 'center' }}>
        <Icon name="close" size={16} color={color.tertiaryLabel} />
      </Pressable>
    </View>
  );
}
