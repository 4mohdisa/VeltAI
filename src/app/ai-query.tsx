// Ask Lume — one-question-at-a-time (NOT a chat history). Shows only the latest
// answer. Suggestion chips fill the input (never auto-send). Every AI path
// degrades: `ask` never throws, and a 503/error surfaces the unavailable state
// only after the user has actually sent a question.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { track } from '@/lib/analytics';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { TextField } from '@/components/forms/TextField';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { TypingIndicator } from '@/components/ai';
import { useAIQuery } from '@/lib/data/aiBrain';
import { hasAiConsent } from '@/lib/ai/consent';
import { closeOrFallback, usePushOnce } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useMounted } from '@/lib/useMounted';
import { color, space, radius, layout, surface, categoryAccent } from '@/lib/design/tokens';

const SUGGESTION_KEYS = [
  'aiQuery.suggestionProtein',
  'aiQuery.suggestionGymDays',
  'aiQuery.suggestionTopFood',
  'aiQuery.suggestionGoal',
] as const;

// What is typed, asked and answered belongs to the session it was asked in: a new one
// starts afresh, and an answer that comes after it counts for nothing.
export default function AIQueryScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  // Feature entered — one mount event per major surface, so "which features
  // does anyone actually open?" is answerable without a per-screen scheme.
  useEffect(() => track('feature_used', { name: 'ai_brain' }), []);

  return <AskLume key={session} session={session} />;
}

function AskLume({ session }: { session: number }) {
  const { t } = useTranslation();
  const { ask, loading, unavailable } = useAIQuery();
  const [input, setInput] = useState('');
  const [question, setQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [attempted, setAttempted] = useState(false);
  // Set from the first press until its send ends: `loading` only turns on inside
  // ask(), after the consent read, so a second press or Return in that gap must
  // not send the question again.
  const sending = useRef(false);
  const mounted = useMounted();
  // Once per visit: a second tap before the consent screen covers this one would open it again.
  const { pushOnce } = usePushOnce();
  // A reply for a screen that has closed, or for an earlier session, counts for nothing.
  const isCurrent = () => mounted.current && queueSession() === session;

  const canSend = input.trim().length > 0 && !loading;

  const onSend = async () => {
    const q = input.trim();
    if (!q || loading || sending.current) return;
    sending.current = true;
    try {
      // 5.1.2(i): the question + data summary are processed by Google Gemini —
      // the consent screen comes before the first send. The typed question stays
      // in the field, so after accepting the user sends it again.
      if (!(await hasAiConsent())) {
        if (isCurrent()) pushOnce('/ai-consent');
        return;
      }
      if (!isCurrent()) return;
      setAttempted(true);
      setQuestion(q);
      setAnswer('');
      setInput('');
      const res = await ask(q); // never throws; '' on unavailable
      if (!isCurrent()) return;
      if (res === null) {
        setInput(q);
        setAttempted(false);
        return;
      }
      setAnswer(res);
    } finally {
      sending.current = false;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.white }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header: back control + title + subheading */}
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.xs }}>
          <Pressable
            // Opened from a deep link or as the entry screen there is no history:
            // land on the Food tab, as AI consent does.
            onPress={() => closeOrFallback('/(tabs)/food')}
            accessibilityLabel={t('aiQuery.back')}
            style={{ alignSelf: 'flex-start' }}
          >
            <Icon name="chevron-back" size={26} color={color.label} />
          </Pressable>
          <View style={{ paddingHorizontal: space.xs, gap: space.xs }}>
            <Text variant="title1" color={color.label}>
              {t('insights.askLume')}
            </Text>
            <Text variant="callout" color={color.secondaryLabel}>
              {t('aiQuery.subtitle')}
            </Text>
          </View>
        </View>

        {/* Answer area (middle) */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1, padding: space.xl, justifyContent: 'center' }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {!attempted && !unavailable ? (
            <View style={{ alignItems: 'center', gap: space.md }}>
              <Icon name="sparkles" size={40} color={categoryAccent.ai} />
              <Text variant="body" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
                {t('aiQuery.emptyPrompt')}
              </Text>
            </View>
          ) : loading ? (
            <View style={{ alignItems: 'flex-start' }}>
              <TypingIndicator />
            </View>
          ) : unavailable ? (
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <Icon name="alert-circle-outline" size={36} color={color.tertiaryLabel} />
              <Text variant="bodyBold" color={color.label} style={{ textAlign: 'center' }}>
                {t('aiQuery.unavailableTitle')}
              </Text>
              {/* A 503 carries the server's own explanation, which ask() returns;
                  every other failure returns '' and keeps the generic copy. */}
              <Text variant="callout" color={color.secondaryLabel} style={{ textAlign: 'center' }}>
                {answer || t('aiQuery.unavailableMessage')}
              </Text>
            </View>
          ) : answer.trim() ? (
            <View style={{ gap: space.sm }}>
              {question ? (
                <Text variant="footnote" color={color.secondaryLabel}>
                  {question}
                </Text>
              ) : null}
              <Text variant="body" color={color.label}>
                {answer}
              </Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <Icon name="sparkles" size={36} color={color.tertiaryLabel} />
              <Text variant="bodyBold" color={color.label} style={{ textAlign: 'center' }}>
                {t('aiQueryAnswer.empty')}
              </Text>
            </View>
          )}
        </ScrollView>

        {/* Bottom: always-available suggestion chips + chat-style input */}
        <View style={{ gap: space.md, paddingBottom: space.sm }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.lg }}
          >
            {SUGGESTION_KEYS.map((key) => t(key)).map((chip) => (
              <Pressable
                key={chip}
                onPress={() => setInput(chip)}
                minTapTarget={false}
                hitSlop={6}
                accessibilityLabel={chip}
                style={{
                  paddingHorizontal: space.md,
                  paddingVertical: space.sm,
                  backgroundColor: surface.card,
                  borderRadius: radius.pill,
                }}
              >
                <Text variant="footnote" color={color.label}>
                  {chip}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              paddingHorizontal: space.lg,
            }}
          >
            <View style={{ flex: 1 }}>
              <TextField
                value={input}
                onChangeText={setInput}
                accessibilityLabel={t('aiQuery.inputLabel')}
                placeholder={t('aiQuery.placeholder')}
                editable={!loading}
                returnKeyType="send"
                onSubmitEditing={() => {
                  if (canSend) void onSend();
                }}
              />
            </View>
            <Pressable
              onPress={() => void onSend()}
              disabled={!canSend}
              minTapTarget={false}
              accessibilityLabel={t('feedback.send')}
              style={{
                width: layout.buttonHeight,
                height: layout.buttonHeight,
                borderRadius: radius.full,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: canSend ? color.primary : surface.card,
              }}
            >
              <Icon name="send" size={20} color={canSend ? color.onPrimary : color.tertiaryLabel} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
