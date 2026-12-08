// Row 14a · Shows the feedback chip above the tab bar for the last used feature.
// Only a tab at rest shows it: another screen or sheet, the open add menu, the
// keyboard or a toast all count as an action under way.
import { useEffect, useState } from 'react';
import { usePathname } from 'expo-router';
import { Keyboard, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { showToast, useToastStore } from '@/components/display/toastStore';
import { track } from '@/lib/analytics';
import { api } from '@/lib/api';
import { isSaved, readInSession, storeInSession } from '@/lib/data/session';
import { radius, shadow, space, zIndex } from '@/lib/design/tokens';
import type { FeatureKey, FeatureRating } from '@/lib/feedback/features';
import { useFeatureUse } from '@/lib/feedback/featureUse';
import { FeatureFeedbackChip } from './FeatureFeedbackChip';

const TAB_PATHS = ['/', '/food', '/gym'];

function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const subs = [
      Keyboard.addListener('keyboardDidShow', () => setVisible(true)),
      Keyboard.addListener('keyboardDidHide', () => setVisible(false)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);
  return visible;
}

export function FeatureFeedbackHost({ bottom, menuOpen }: { bottom: number; menuOpen: boolean }) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const keyboardVisible = useKeyboardVisible();
  const toastShowing = useToastStore((s) => s.current !== null);
  const use = useFeatureUse((s) => s.last);
  if (!use) return null;

  // False only when the send failed: a reply dropped after a sign out or account switch is not a failure.
  const rate = async (feature: FeatureKey, rating: FeatureRating, note?: string): Promise<boolean> => {
    try {
      const request = api.feedback.post({ kind: 'feature_rating', feature, rating, ...(note ? { note } : {}) });
      await storeInSession(readInSession(request, isSaved), () => {
        track('feature_rated', { feature, rating });
        showToast({ message: t('feedback.rating.sent'), tone: 'success' });
      });
      return true;
    } catch {
      showToast({ message: t('feedback.rating.error'), tone: 'error' });
      return false;
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: space.lg,
        right: space.lg,
        bottom,
        zIndex: zIndex.fab,
        alignItems: 'center',
      }}
    >
      <View style={{ borderRadius: radius.pill, ...shadow.md }}>
        <FeatureFeedbackChip
          key={`${use.feature}:${use.at}`}
          use={use}
          duringAction={menuOpen || keyboardVisible || toastShowing || !TAB_PATHS.includes(pathname)}
          onRate={(rating, note) => rate(use.feature, rating, note)}
        />
      </View>
    </View>
  );
}
