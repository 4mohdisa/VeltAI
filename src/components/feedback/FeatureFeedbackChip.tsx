// Row 14a · A one-line "was this useful?" chip shown after a feature is used.
// It renders only when the throttle allows a prompt for this feature. Showing
// it is the prompt, so that is when it is recorded, answered or not. An answer,
// the close control or a new action hides it. A failed save is dropped: it
// never blocks the answer. A rating that failed to send gives its prompt back,
// so the user can try again. A thumb first asks a follow-up: thumbs up what the user
// likes, thumbs down what went wrong with reason chips. The note is sent with the
// rating; Skip sends the rating alone.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/forms/Button';
import { MultiSelectField, toggleValue } from '@/components/forms/MultiSelectField';
import { TextField } from '@/components/forms/TextField';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { color, radius, space, surface } from '@/lib/design/tokens';
import { MAX_FEEDBACK_TEXT } from '@/lib/feedback/copy';
import type { FeatureRating } from '@/lib/feedback/features';
import { isRecentUse, type FeatureUse } from '@/lib/feedback/featureUse';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { canPromptFeature, clampToNow, recordPrompt, type FeedbackPromptState } from '@/lib/feedback/throttle';
import { useSettingsStore } from '@/lib/settings/store';

/** Quick reasons after a thumbs down; labels under feedback.chip.reasons. */
export const DOWN_REASONS = ['wrong', 'slow', 'confusing', 'missing'] as const;

export function FeatureFeedbackChip({
  use,
  duringAction,
  onRate,
}: {
  use: FeatureUse;
  duringAction: boolean;
  onRate: (rating: FeatureRating, note?: string) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState<FeatureRating | null>(null);
  const prompted = useRef<{ before: FeedbackPromptState; at: number } | null>(null);
  const sendingRef = useRef(false);
  const askForFeedback = useSettingsStore((s) => s.askForFeedback);
  const dontAskAgain = useSettingsStore((s) => s.dontAskAgain);
  const blockedByUser = !askForFeedback || dontAskAgain.includes(use.feature);
  // The keyboard for the note counts as an action, so it must not close the step.
  if (shown && ((duringAction && !asking) || blockedByUser)) setShown(false);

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
  const rate = async (...answer: [rating: FeatureRating, note?: string]) => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setShown(false);
    setAsking(null);
    try {
      const isSent = await onRate(...answer).catch(() => true);
      if (!isSent) await releasePrompt().catch(() => undefined);
    } finally {
      sendingRef.current = false;
    }
  };

  if (asking) return <FollowUpStep rating={asking} onSend={(note) => void rate(asking, note)} onSkip={() => void rate(asking)} />;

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
      <Pressable accessibilityLabel={t('feedback.chip.thumbsUp')} onPress={() => setAsking('up')} style={{ alignItems: 'center' }}>
        <Icon name="hand.thumbsup" size={18} color={color.label} />
      </Pressable>
      <Pressable accessibilityLabel={t('feedback.chip.thumbsDown')} onPress={() => setAsking('down')} style={{ alignItems: 'center' }}>
        <Icon name="hand.thumbsdown" size={18} color={color.label} />
      </Pressable>
      <Pressable accessibilityLabel={t('feedback.chip.dismiss')} onPress={() => setShown(false)} haptic={false} style={{ alignItems: 'center' }}>
        <Icon name="close" size={16} color={color.tertiaryLabel} />
      </Pressable>
    </View>
  );
}

function FollowUpStep({
  rating,
  onSend,
  onSkip,
}: {
  rating: FeatureRating;
  onSend: (note: string) => void;
  onSkip: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [reasons, setReasons] = useState<string[]>([]);
  const [text, setText] = useState('');
  const labels = DOWN_REASONS.filter((key) => reasons.includes(key)).map((key) => t(`feedback.chip.reasons.${key}`));
  const note = [labels.join(', '), text.trim()].filter(Boolean).join('\n').slice(0, MAX_FEEDBACK_TEXT);

  return (
    <View style={{ width: width - 2 * space.lg, gap: space.md, backgroundColor: surface.card, borderRadius: radius.lg, padding: space.lg }}>
      <Text variant="title3" color={color.label} accessibilityRole="header">
        {t(rating === 'up' ? 'feedback.chip.whatDoYouLike' : 'feedback.chip.whatWentWrong')}
      </Text>
      {rating === 'down' ? (
        <MultiSelectField
          options={DOWN_REASONS.map((value) => ({ value, label: t(`feedback.chip.reasons.${value}`) }))}
          selected={reasons}
          // From the picks as they are at the tap: a second tap before the next draw would
          // start from the old list and undo the first.
          onChange={(_next, tapped) => setReasons((picked) => toggleValue(picked, tapped))}
        />
      ) : null}
      <TextField
        label={t('feedback.chip.noteLabel')}
        value={text}
        onChangeText={setText}
        maxLength={MAX_FEEDBACK_TEXT}
        multiline
      />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button title={t('feedback.chip.skip')} variant="tertiary" onPress={onSkip} style={{ flex: 1 }} />
        <Button title={t('feedback.chip.send')} disabled={!note} onPress={() => onSend(note)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
