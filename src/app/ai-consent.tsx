// AI consent (guideline 5.1.2(i)): what is sent to which AI provider and why,
// before the first scan or insight. Allow records the server consent first and
// then the device flag (acceptAiConsent), then returns to the screen that asked;
// Not now records nothing. The two choices carry equal weight, as consent must
// be freely given. A save that fails, the device's included, is told here; one the server
// failed after the screen was left, in a toast. One whose user has left says nothing and
// opens nothing. One saved behind another screen, here or on another consent screen,
// returns once this screen is in front again, if the consent still holds then.
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Button } from '@/components/forms/Button';
import { ErrorState } from '@/components/display/ErrorState';
import { showToast } from '@/components/display/toastStore';
import { Text } from '@/components/primitives/Text';
import { color, space } from '@/lib/design/tokens';
import { acceptAiConsent, hasAiConsent } from '@/lib/ai/consent';
import { replace } from '@/lib/nav';
import { queueSession } from '@/lib/offline/queue';

const SECTIONS = ['what', 'who', 'why'] as const;

// 'saved': consent was given behind another screen, with the return still to make.
type Status = 'idle' | 'saving' | 'saved' | 'error';

// Back to whoever pushed this screen; with no history, the Food tab.
const leave = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/food'));
const returnTo = (origin: string | undefined) => (origin ? replace(origin) : leave());

export default function AiConsentScreen() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Status>('idle');
  // The screen that replaced itself with this one (aiConsentHref). An app path
  // only: a deep link must not be able to send the user anywhere else.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const origin = from?.startsWith('/') && !from.startsWith('//') ? from : undefined;

  // Going back acts on the screen in front, so only while that is this one.
  const isInFront = useRef(true);
  // The session last known here without consent, or that gave it here. A consent the device
  // already had counts for nothing: the server may have refused it (403), so Allow stays.
  const askedIn = useRef<number | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      isInFront.current = true;
      let active = true;
      if (status !== 'saving') {
        const session = queueSession();
        void hasAiConsent().then((ok) => {
          if (!ok) askedIn.current = session;
          if (!active) return;
          const isGiven = ok && queueSession() === askedIn.current;
          if (status !== 'saved') {
            if (isGiven) setStatus('saved');
          } else if (isGiven) returnTo(origin);
          // Withdrawn in the screen that was in front, or of a session that is over by now.
          else setStatus('idle');
        });
      }
      return () => {
        active = false;
        isInFront.current = false;
      };
    }, [status, origin]),
  );

  // `saving` reaches the buttons only on the next render, so a second press in the same
  // moment must not save again, nor go back a second time when both are answered.
  const sending = useRef(false);

  const accept = async () => {
    if (sending.current) return;
    sending.current = true;
    const session = queueSession();
    setStatus('saving');
    try {
      const isSaved = await acceptAiConsent();
      if (!isInFront.current) {
        if (isSaved) askedIn.current = session;
        setStatus(isSaved ? 'saved' : 'idle');
      } else if (!isSaved) setStatus(queueSession() === session ? 'error' : 'idle');
      else returnTo(origin);
    } catch {
      setStatus(isInFront.current ? 'error' : 'idle');
      if (!isInFront.current) showToast({ message: t('aiConsent.screen.error'), tone: 'error' });
    } finally {
      sending.current = false;
    }
  };

  const saving = status === 'saving';
  const isAnswered = saving || status === 'saved';

  return (
    <Screen
      variant="floating"
      eyebrow={t('aiConsent.screen.eyebrow')}
      title={t('aiConsent.screen.title')}
      showBack
      onBack={leave}
      contentStyle={{ gap: space.lg }}
      footer={
        <View style={{ gap: space.md / 2 }}>
          <Button
            title={t('aiConsent.screen.accept')}
            variant="secondary"
            loading={saving}
            disabled={isAnswered}
            onPress={() => void accept()}
          />
          <Button
            title={t('aiConsent.screen.decline')}
            variant="secondary"
            disabled={isAnswered}
            onPress={leave}
          />
        </View>
      }
    >
      {SECTIONS.map((section) => (
        <View key={section} style={{ gap: space.sm }}>
          <Text variant="title3" color={color.label}>
            {t(`aiConsent.screen.${section}Title`)}
          </Text>
          <Text variant="body" color={color.label}>
            {t(`aiConsent.screen.${section}`)}
          </Text>
        </View>
      ))}
      <Text variant="footnote" color={color.secondaryLabel}>
        {t('aiConsent.screen.withdraw')}
      </Text>
      {status === 'error' ? (
        <ErrorState
          message={t('aiConsent.screen.error')}
          retryLabel={t('common.tryAgain')}
          onRetry={() => void accept()}
        />
      ) : null}
    </Screen>
  );
}
