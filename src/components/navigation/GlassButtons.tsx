// Liquid Glass nav buttons — back / close / save. These float above content as
// glass controls (nav layer ONLY — never on cards/lists/content). On the iOS 26
// SDK they use the real system Liquid Glass via expo-glass-effect; otherwise they
// fall back to a clean light BlurView material circle. Icon inside is black.
// Press feedback is opacity only (no spring) via the Pressable primitive.
import { useRef, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { color, layout, radius, shadow, space, surface } from '@/lib/design/tokens';
import { useReduceTransparency } from '@/lib/design/reduceTransparency';
import { useReduceMotion } from '@/lib/design/reduceMotion';
import { closeOrFallback } from '@/lib/nav';

const LIQUID = isLiquidGlassAvailable();
const SIZE = layout.tapTarget; // 44pt — HIG minimum touch target

/** The design's own values for the back circle. No token covers them. */
const BACK_ICON_SIZE = 18;
const BACK_SHADOW = { ...shadow.md, shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } };
const BACK_RING_WIDTH = 0.5;
const BACK_RING = 'rgba(255, 255, 255, 0.75)';

// Solid opaque fallback for Reduce Transparency (HIG §11): a flat monochrome
// surface with a hairline edge so the control still reads as a button.
const solidGlass: ViewStyle = { backgroundColor: surface.card, borderWidth: layout.borderWidth, borderColor: color.gray200 };

function GlassCircle({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceTransparency = useReduceTransparency();
  const reduceMotion = useReduceMotion();
  const base: ViewStyle = {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  };

  if (reduceTransparency) {
    return <View style={[base, solidGlass, style]}>{children}</View>;
  }
  if (LIQUID) {
    // isInteractive off under Reduce Motion → no specular/motion response.
    return (
      <GlassView glassEffectStyle="regular" colorScheme="light" isInteractive={!reduceMotion} style={[base, style]}>
        {children}
      </GlassView>
    );
  }
  // Fallback: clean light material circle.
  return (
    <BlurView tint="light" intensity={40} style={[base, { backgroundColor: surface.card }, style]}>
      {children}
    </BlurView>
  );
}

/**
 * GlassSurface — the same three-way material ladder as the circular buttons
 * (real Liquid Glass → BlurView → opaque under Reduce Transparency), but with a
 * caller-supplied shape. The floating tab bar uses it for its pill.
 *
 * Exported so the ladder lives in exactly one place: a second hand-rolled copy
 * would drift the moment one of the three branches changes.
 *
 * Do NOT animate opacity on this or any ancestor — `opacity: 0` collapses the
 * glass effect outright rather than fading it.
 */
export function GlassSurface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduceTransparency = useReduceTransparency();
  const reduceMotion = useReduceMotion();

  if (reduceTransparency) {
    return <View style={[{ overflow: 'hidden' }, solidGlass, style]}>{children}</View>;
  }
  if (LIQUID) {
    return (
      <GlassView
        glassEffectStyle="regular"
        colorScheme="light"
        isInteractive={!reduceMotion}
        style={[{ overflow: 'hidden' }, style]}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <BlurView tint="light" intensity={50} style={[{ overflow: 'hidden', backgroundColor: surface.card }, style]}>
      {children}
    </BlurView>
  );
}

export type GlassNavButtonProps = {
  onPress?: () => void;
  testID?: string;
};

// A visible back/close control that does nothing is worse than no control.
// When the screen IS the navigation root — deep link, notification tap, or a
// route presented as the entry screen — canGoBack() is false and these used to
// fall through to nothing at all: no navigation, no disabled state, no
// feedback. Fall back to the app's home tab so there is always a way out.
function goBackOrHome() {
  closeOrFallback('/(tabs)');
}

export function GlassBackButton({ onPress, label, testID }: GlassNavButtonProps & { label?: string }) {
  const { t } = useTranslation();
  const reduceTransparency = useReduceTransparency();
  // A second tap in the same frame would go back again and pop the screen behind. A back
  // the screen cancels (a step flow stepping back inside itself) re-arms on the next frame.
  const pending = useRef(false);
  const handlePress = () => {
    if (pending.current) return;
    pending.current = true;
    requestAnimationFrame(() => {
      pending.current = false;
    });
    if (onPress) onPress();
    else goBackOrHome();
  };
  // HIG §4.2: where iOS shows it, the back control names the previous screen
  // ("‹ Food") instead of a bare arrow. A label turns the circle into a pill.
  return (
    <Pressable
      haptic={false}
      onPress={handlePress}
      accessibilityLabel={label ? t('common.backTo', { label }) : t('common.goBack')}
      testID={testID}
    >
      {/* Shadow wrapper: the glass clips its content (overflow hidden), so the drop shadow lives here. */}
      <View style={{ borderRadius: radius.full, ...BACK_SHADOW }}>
        <GlassCircle style={label ? { width: undefined, paddingHorizontal: space.md, flexDirection: 'row', gap: space.xs } : undefined}>
          <Icon name="chevron-back" size={BACK_ICON_SIZE} color={color.black} />
          {label ? (
            <Text variant="bodyMedium" color={color.black} numberOfLines={1}>
              {label}
            </Text>
          ) : null}
        </GlassCircle>
        {/* The ring sits over the glass, not in it, because the glass clips. */}
        {reduceTransparency ? null : (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: radius.full,
              borderWidth: BACK_RING_WIDTH,
              borderColor: BACK_RING,
            }}
          />
        )}
      </View>
    </Pressable>
  );
}

export function GlassCloseButton({ onPress, testID }: GlassNavButtonProps) {
  const { t } = useTranslation();
  // A second tap in the same frame would go back again and pop the screen behind. A close
  // the screen cancels re-arms on the next frame.
  const pending = useRef(false);
  const handlePress = () => {
    if (pending.current) return;
    pending.current = true;
    requestAnimationFrame(() => {
      pending.current = false;
    });
    if (onPress) onPress();
    else goBackOrHome();
  };
  return (
    <Pressable haptic={false} onPress={handlePress} accessibilityLabel={t('common.close')} testID={testID}>
      <GlassCircle>
        <Icon name="close" size={18} color={color.black} />
      </GlassCircle>
    </Pressable>
  );
}

export type GlassSaveButtonProps = GlassNavButtonProps & {
  /** Render "Done" text instead of a checkmark glyph. */
  label?: string;
  disabled?: boolean;
};

export function GlassSaveButton({ onPress, label, disabled, testID }: GlassSaveButtonProps) {
  const { t } = useTranslation();
  return (
    <Pressable
      haptic={false}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label ?? t('common.done')}
      testID={testID}
    >
      <GlassCircle style={label ? { width: undefined, paddingHorizontal: space.lg } : undefined}>
        {label ? (
          <Text variant="bodyBold" color={color.black}>
            {label}
          </Text>
        ) : (
          <Icon name="checkmark" size={18} color={color.black} />
        )}
      </GlassCircle>
    </Pressable>
  );
}

/** True when the real iOS Liquid Glass material is in use (vs the blur fallback). */
