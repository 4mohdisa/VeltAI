// Connected apps — link Strava / WHOOP over OAuth and import their workouts, and
// turn Apple Health reads on or off (read only, through the same flow as the
// Settings switch: it asks for permission first, and off forgets what was asked).
// Reads GET /api/integrations; connect opens the provider's OAuth URL in a
// browser (expo-web-browser), sync imports activities. When the backend has no
// credentials configured the connect call 503s and the row explains the
// provider isn't available yet. Offline-safe: a failed first list reads as nothing
// connected, so the eyebrow says "Nothing connected" and each provider row
// shows its own not-connected status (blurb and Connect button), under a
// LoadFailedNotice with Retry so the failure is not mistaken for the truth.
// A list that fails after one has landed keeps the last one, under the same notice.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { PixelRatio, View } from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import Svg, { Path } from 'react-native-svg';

import { Screen } from '@/components/navigation/Screen';
import { BrandIcon, type Brand } from '@/components/display/BrandIcon';
import { Card } from '@/components/display/Card';
import { LoadFailedNotice, Skeleton } from '@/components/display';
import { mixHex } from '@/components/domain/GymCalendar';
import { Button } from '@/components/forms/Button';
import { Icon } from '@/components/primitives/Icon';
import { Pressable } from '@/components/primitives/Pressable';
import { Text } from '@/components/primitives/Text';
import { showToast } from '@/components/display/toastStore';
import { categoryAccent, color, radius, space } from '@/lib/design/tokens';
import { api, ApiError } from '@/lib/api';
import { track } from '@/lib/analytics';
import { readInSession, storeInSession } from '@/lib/data/session';
import { queueSession, subscribe } from '@/lib/offline/queue';
import type { IntegrationConnection } from '@/lib/types';
import { APP_SCHEME } from '@/lib/appVersion';
import { setAppleHealth, useAppleHealthStatus } from '@/lib/health';

type OAuthProvider = {
  key: Extract<Brand, 'strava' | 'whoop'>;
  name: string;
  /** The design's drawn glyph (Profile bundle b09a5e65 :664-670), stroked in `stroke`,
   *  for a provider the app holds no official brand file for (BRAND_ASSETS.md). */
  drawn?: { glyph: string; stroke: string };
  blurbKey: 'profile.integrations.stravaBlurb' | 'profile.integrations.whoopBlurb';
  /** The brand's own connect button where its guidelines require one, in place of the
   *  app's "Connect {name}" Button: the official file at its 1x size, read out by the
   *  brand's own wording (BRAND_ASSETS.md). */
  connectButton?: { source: number; width: number; height: number; labelKey: 'profile.integrations.connectWithStrava' };
  connect: () => Promise<{ url: string }>;
  sync: () => Promise<{ imported: number; skipped: number }>;
};

const PROVIDERS: OAuthProvider[] = [
  {
    key: 'strava',
    name: 'Strava',
    blurbKey: 'profile.integrations.stravaBlurb',
    connectButton: {
      source: require('../../../assets/brand/strava/btn_strava_connect_with_orange.svg'),
      width: 237,
      height: 48,
      labelKey: 'profile.integrations.connectWithStrava',
    },
    connect: api.integrations.connectStrava,
    sync: api.integrations.syncStrava,
  },
  {
    key: 'whoop',
    name: 'WHOOP',
    drawn: {
      glyph:
        'M8.6 4.6h6.8a3.4 3.4 0 013.4 3.4v8a3.4 3.4 0 01-3.4 3.4H8.6A3.4 3.4 0 015.2 16V8a3.4 3.4 0 013.4-3.4ZM9.4 9.4l2.6 5.2 2.6-5.2',
      stroke: color.label,
    },
    blurbKey: 'profile.integrations.whoopBlurb',
    connect: api.integrations.connectWhoop,
    sync: api.integrations.syncWhoop,
  },
];

/** The design's provider row (Profile bundle b09a5e65 :442, :447). No token
 *  covers either: an 11 gap between the glyph and the name block, and a
 *  600 16/21 name. */
const PROVIDER_ROW_GAP = 11;
const PROVIDER_NAME_SIZE = 16;
const PROVIDER_NAME_LINE_HEIGHT = 21;

/** The design's glyph chip (bundle :443-444, :822): a 34 square tinted with the
 *  provider colour at 14% on white, holding a 19 glyph stroked at 1.9. No token
 *  covers these. */
const PROVIDER_CHIP_SIZE = 34;
const PROVIDER_CHIP_TINT = 0.14;
const PROVIDER_GLYPH_SIZE = 19;
const PROVIDER_GLYPH_STROKE = 1.9;

/** A brand's official connect button, drawn from its file unaltered. `title` is its
 *  accessibility label; while `loading` it cannot be pressed again. */
function BrandConnectButton({
  file,
  title,
  loading,
  onPress,
}: {
  file: NonNullable<OAuthProvider['connectButton']>;
  title: string;
  loading: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityLabel={title}
      accessibilityState={{ disabled: loading, busy: loading }}
      style={{ alignSelf: 'center' }}
    >
      <Image source={file.source} contentFit="contain" accessible={false} style={{ width: file.width, height: file.height }} />
    </Pressable>
  );
}

/** Apple Health's key for the busy and sending guards, beside the OAuth providers'. */
const APPLE_HEALTH = 'appleHealth';

/** The design's tinted glyph chip, shared by every provider without an official file. */
function GlyphChip({ tint, children }: { tint: string; children: ReactNode }) {
  return (
    <View
      style={{
        width: PROVIDER_CHIP_SIZE,
        height: PROVIDER_CHIP_SIZE,
        borderRadius: radius.sm,
        backgroundColor: mixHex(tint, color.white, PROVIDER_CHIP_TINT),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

/** A provider's name over its one-line status, the same for every card. */
function ProviderTitle({ name, status, positive }: { name: string; status: string; positive: boolean }) {
  return (
    <View style={{ flex: 1, gap: 1 }}>
      <Text
        variant="bodyBold"
        color={color.label}
        style={{ fontSize: PROVIDER_NAME_SIZE, lineHeight: PROVIDER_NAME_LINE_HEIGHT * PixelRatio.getFontScale() }}
      >
        {name}
      </Text>
      <Text variant="footnote" color={positive ? categoryAccent.positive : color.secondaryLabel}>
        {status}
      </Text>
    </View>
  );
}

/** A compact relative time. A date that cannot be read says so, and one ahead of the
 *  clock reads as just now. */
export function ago(iso: string, t: TFunction): string {
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return t('profile.integrations.syncTimeUnknown');
  const mins = Math.max(0, Math.round((Date.now() - at) / 60000));
  if (mins < 1) return t('profile.integrations.justNow');
  if (mins < 60) return t('profile.integrations.minutesAgo', { count: mins });
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return t('profile.integrations.hoursAgo', { count: hrs });
  return t('profile.integrations.daysAgo', { count: Math.round(hrs / 24) });
}

// What is read and done belongs to the session it was begun in: a new one starts afresh,
// and an answer that comes after it counts for nothing.
export default function IntegrationsScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <Integrations key={session} session={session} />;
}

function Integrations({ session }: { session: number }) {
  const { t } = useTranslation();
  // null until a list lands: a retry with nothing held shows the skeleton, one with a list keeps it.
  const [conns, setConns] = useState<IntegrationConnection[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Each provider is busy on its own, so one's answer never ends another's spinner.
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  // `busy` shows on the next render only, so a second tap in the same frame would send
  // again: a second sign-in page, sync or disconnect, and a second toast. Per provider.
  const sending = useRef(new Set<string>());
  // The provider's page links the account that opened it, so it closes when that one leaves.
  const pageOpen = useRef(false);

  useEffect(
    () => () => {
      if (pageOpen.current) WebBrowser.dismissAuthSession();
    },
    [],
  );

  const load = useCallback(
    () =>
      storeInSession(api.integrations.list(), (list) => {
        setConns(list);
        setFailed(false);
        setLoading(false);
      }).catch(() => {
        // The list held stays: nothing read yet shows every provider as not connected.
        setFailed(true);
        setLoading(false);
      }),
    [],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Retry says it is reading: the eyebrow, and the skeleton when no list is held.
  const retry = () => {
    setFailed(false);
    setLoading(true);
    return load();
  };

  const statusOf = (key: string) => conns?.find((c) => c.provider === key);
  const awaitingFirstList = loading && conns === null;
  const health = useAppleHealthStatus();

  // Eyebrow reports what is actually connected. Apple Health counts only where this
  // build and device can read it.
  const connectedCount = PROVIDERS.filter((p) => statusOf(p.key)?.connected).length + (health === 'connected' ? 1 : 0);
  const providerCount = PROVIDERS.length + (health === 'unavailable' ? 0 : 1);
  const eyebrow = loading
    ? t('profile.connectionsSyncing')
    : connectedCount === 0
      ? t('profile.connectionsNone')
      : t('profile.connectionsCount', { count: connectedCount, total: providerCount });

  /** One action on a provider, then the list again. */
  const run = async <T,>(key: string, request: () => Promise<T>, onDone: (answer: T) => void, onFailed: (e: unknown) => void) => {
    if (sending.current.has(key)) return;
    sending.current.add(key);
    setBusy((was) => ({ ...was, [key]: true }));
    try {
      if (await storeInSession(request(), onDone)) await load();
    } catch (e) {
      onFailed(e);
    } finally {
      sending.current.delete(key);
      if (queueSession() === session) setBusy((was) => ({ ...was, [key]: false }));
    }
  };

  const onConnect = (p: OAuthProvider) => {
    // The return URL must use the scheme app.json actually registers. It was
    // once hardcoded on both sides to a scheme app.json did NOT register, so
    // a callback that escaped the auth session had nowhere to return to.
    // APP_SCHEME reads app.json, so a rename cannot re-open that gap. The backend
    // returns to .../success or .../error, so the page waits for either.
    const returnTo = `${APP_SCHEME}://integrations/${p.key}/`;
    const connectFailed = () =>
      showToast({ message: t('profile.integrations.connectFailed', { name: p.name }), tone: 'error' });
    return run(
      p.key,
      async () => {
        // The page links the account that asked, so it opens for no other.
        const { url } = await readInSession(p.connect(), () => true);
        pageOpen.current = true;
        try {
          return await WebBrowser.openAuthSessionAsync(url, returnTo);
        } finally {
          pageOpen.current = false;
        }
      },
      (result) => {
        if (result.type !== 'success') return;
        if (result.url === `${returnTo}success`) track('integration_connected', { provider: p.key });
        else connectFailed();
      },
      (e) => {
        if (e instanceof ApiError && e.status === 503) {
          showToast({ message: t('profile.integrations.unavailable', { name: p.name }), tone: 'info' });
        } else {
          connectFailed();
        }
      },
    );
  };

  const onSync = (p: OAuthProvider) =>
    run(
      p.key,
      p.sync,
      ({ imported, skipped }) =>
        showToast({ message: t('profile.integrations.syncDone', { name: p.name, imported, skipped }), tone: 'success' }),
      () => showToast({ message: t('profile.integrations.syncFailed', { name: p.name }), tone: 'error' }),
    );

  const onDisconnect = (p: OAuthProvider) =>
    run(
      p.key,
      () => api.integrations.disconnect(p.key),
      () => {
        // Dropped here too, so a failed list after it cannot show the provider still connected.
        setConns((held) => held?.filter((c) => c.provider !== p.key) ?? null);
        showToast({ message: t('profile.integrations.disconnected', { name: p.name }), tone: 'info' });
      },
      () => showToast({ message: t('profile.integrations.disconnectFailed', { name: p.name }), tone: 'error' }),
    );

  const healthName = t('settings.appleHealth');
  const onHealth = (on: boolean) =>
    run(
      APPLE_HEALTH,
      () => setAppleHealth(on),
      () => {
        if (!on) showToast({ message: t('profile.integrations.disconnected', { name: healthName }), tone: 'info' });
      },
      () => showToast({ message: t('profile.integrations.connectFailed', { name: healthName }), tone: 'error' }),
    );

  return (
    <Screen variant="floating" eyebrow={eyebrow} title={t('profile.connectedApps')} showBack contentStyle={{ gap: space.xl }}>
      <Text variant="footnote" color={color.secondaryLabel}>
        {t('profile.integrations.intro')}
      </Text>
      <View style={{ gap: space.sm }}>
        {failed ? <LoadFailedNotice message={t('integrationsDetails.loadFailed')} onRetry={retry} /> : null}
        {awaitingFirstList ? (
          <>
            <Skeleton height={140} rounded={radius.xl} />
            <Skeleton height={140} rounded={radius.xl} />
          </>
        ) : (
          PROVIDERS.map((p) => {
            const conn = statusOf(p.key);
            const connected = conn?.connected ?? false;
            const working = busy[p.key] === true;
            return (
              <Card key={p.key} variant="elevated">
                <View style={{ gap: space.md }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: PROVIDER_ROW_GAP }}>
                    {p.drawn ? (
                      <GlyphChip tint={p.drawn.stroke}>
                        <Svg width={PROVIDER_GLYPH_SIZE} height={PROVIDER_GLYPH_SIZE} viewBox="0 0 24 24" fill="none">
                          <Path
                            d={p.drawn.glyph}
                            stroke={p.drawn.stroke}
                            strokeWidth={PROVIDER_GLYPH_STROKE}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                      </GlyphChip>
                    ) : (
                      <BrandIcon brand={p.key} size={PROVIDER_CHIP_SIZE} />
                    )}
                    <ProviderTitle
                      name={p.name}
                      positive={connected}
                      status={
                        connected
                          ? conn?.last_sync_at
                            ? t('profile.integrations.connectedSynced', { time: ago(conn.last_sync_at, t) })
                            : t('profile.integrations.connected')
                          : t(p.blurbKey)
                      }
                    />
                  </View>

                  {connected ? (
                    <View style={{ flexDirection: 'row', gap: space.sm }}>
                      <View style={{ flex: 1 }}>
                        <Button title={t('profile.integrations.syncNow')} variant="secondary" loading={working} onPress={() => onSync(p)} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Button title={t('profile.integrations.disconnect')} variant="tertiary" disabled={working} onPress={() => onDisconnect(p)} />
                      </View>
                    </View>
                  ) : p.connectButton ? (
                    <BrandConnectButton
                      file={p.connectButton}
                      title={t(p.connectButton.labelKey)}
                      loading={working}
                      onPress={() => onConnect(p)}
                    />
                  ) : (
                    <Button
                      title={t('profile.integrations.connect', { name: p.name })}
                      variant="primary"
                      loading={working}
                      onPress={() => onConnect(p)}
                    />
                  )}
                </View>
              </Card>
            );
          })
        )}
        {awaitingFirstList ? null : (
          <Card variant="elevated">
            <View style={{ gap: space.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: PROVIDER_ROW_GAP }}>
                <GlyphChip tint={color.label}>
                  <Icon name="heart.text.square" size={PROVIDER_GLYPH_SIZE} color={color.label} />
                </GlyphChip>
                <ProviderTitle
                  name={healthName}
                  positive={health === 'connected'}
                  status={
                    health === 'connected'
                      ? t('profile.integrations.connected')
                      : health === 'unavailable'
                        ? t('profile.integrations.appleHealthUnavailable')
                        : t('profile.integrations.appleHealthBlurb')
                  }
                />
              </View>
              {health === 'connected' ? (
                <Button
                  title={t('profile.integrations.disconnect')}
                  variant="tertiary"
                  disabled={busy[APPLE_HEALTH] === true}
                  onPress={() => onHealth(false)}
                />
              ) : health === 'not_connected' ? (
                <Button
                  title={t('profile.integrations.connect', { name: healthName })}
                  variant="primary"
                  loading={busy[APPLE_HEALTH] === true}
                  onPress={() => onHealth(true)}
                />
              ) : null}
            </View>
          </Card>
        )}
      </View>
    </Screen>
  );
}
