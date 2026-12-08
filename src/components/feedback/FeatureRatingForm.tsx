// Row 14a · Rate one feature from Help and feedback: pick it, thumbs up or down,
// an optional note. A feature the throttle holds back shows why instead of
// sending, and a sent rating counts as that feature's prompt. It is not the day's
// prompt: the user chose to rate, so the chip may still ask about another feature.
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { showToast } from '@/components/display/toastStore';
import { Button } from '@/components/forms/Button';
import { MultiSelectField } from '@/components/forms/MultiSelectField';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { TextField } from '@/components/forms/TextField';
import { track } from '@/lib/analytics';
import { api, type FeedbackDeviceFields } from '@/lib/api';
import { isSaved, readInSession, storeInSession } from '@/lib/data/session';
import { space } from '@/lib/design/tokens';
import { MAX_FEEDBACK_TEXT } from '@/lib/feedback/copy';
import { FEATURE_KEYS, type FeatureKey, type FeatureRating } from '@/lib/feedback/features';
import { loadFeedbackPromptState, saveFeedbackPromptState } from '@/lib/feedback/promptStore';
import { canRateFeature, clampToNow, recordPrompt, type FeedbackPromptState } from '@/lib/feedback/throttle';

const RATINGS: FeatureRating[] = ['up', 'down'];

export function FeatureRatingForm({ deviceFields, onSent }: { deviceFields: FeedbackDeviceFields; onSent: () => void }) {
  const { t } = useTranslation();
  const [prompts, setPrompts] = useState<FeedbackPromptState | null>(null);
  const [feature, setFeature] = useState<FeatureKey | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [rating, setRating] = useState<FeatureRating | ''>('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadFeedbackPromptState().then((loaded) => {
      if (alive) setPrompts(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  const choose = (selected: string[]) => {
    // One choice: keep only the chip just tapped, or none when it is tapped again.
    const next = FEATURE_KEYS.find((key) => key !== feature && selected.includes(key)) ?? null;
    setFeature(next);
    setBlocked(next !== null && prompts !== null && !canRateFeature(prompts, next, Date.now()));
    setFailed(false);
  };

  const canSend = prompts !== null && feature !== null && rating !== '' && !blocked && !sending;

  // `sending` shows on the next render only, so a second tap in the same frame would post
  // the rating again and show a second toast. Help and feedback is keyed by session, so
  // the form starts clear in each one.
  const sendingRef = useRef(false);
  const send = async () => {
    if (!canSend || sendingRef.current) return;
    sendingRef.current = true;
    const trimmed = note.trim();
    setSending(true);
    setFailed(false);
    try {
      const request = api.feedback.post({
        kind: 'feature_rating',
        feature,
        rating,
        ...(trimmed ? { note: trimmed } : {}),
        ...deviceFields,
      });
      if (!(await storeInSession(readInSession(request, isSaved), () => track('feature_rated', { feature, rating })))) return;
      const now = Date.now();
      const next = clampToNow({ ...recordPrompt(prompts, feature, now), lastPromptAt: prompts.lastPromptAt }, now);
      setPrompts(next);
      await storeInSession(saveFeedbackPromptState(next), () => {
        setFeature(null);
        setRating('');
        setNote('');
        showToast({ message: t('feedback.rating.sent'), tone: 'success' });
        onSent();
      });
    } catch {
      setFailed(true);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return (
    <View style={{ gap: space.xl }}>
      <MultiSelectField
        label={t('feedback.rating.featureLabel')}
        options={FEATURE_KEYS.map((value) => ({ value, label: t(`feedback.features.${value}`) }))}
        selected={feature ? [feature] : []}
        onChange={choose}
        disabled={prompts === null || sending}
        error={blocked ? t('feedback.rating.recent') : undefined}
      />
      <SegmentedField
        label={t('feedback.rating.ratingLabel')}
        options={RATINGS.map((value) => ({ value, label: t(`feedback.rating.${value}`) }))}
        value={rating}
        onChange={setRating}
        variant="inset"
        compact
        disabled={sending}
      />
      <TextField
        label={t('feedback.rating.noteLabel')}
        placeholder={t('feedback.rating.notePlaceholder')}
        helper={t('feedback.counter', { count: note.length })}
        value={note}
        onChangeText={setNote}
        maxLength={MAX_FEEDBACK_TEXT}
        multiline
        disabled={sending}
      />
      {failed ? <LoadFailedNotice message={t('feedback.rating.error')} onRetry={() => void send()} /> : null}
      <Button
        title={t('feedback.rating.send')}
        variant="secondary"
        loading={sending}
        disabled={!canSend}
        onPress={() => void send()}
      />
    </View>
  );
}
