// AI brain data hooks — the seam between the AI screens and the backend. Every
// hook tries the API on mount; a failed read leaves the empty/null state and
// sets isError (no throws), a late or wrong-shaped answer included, so the screens still render their
// empty/loading/not-enough-data states with or without a backend. See src/lib/api ai.* for the endpoint
// reconciliation (anomalies + PATCH mark-shown/engaged have no server route and
// resolve to empty/no-op).
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { showToast } from '@/components/display/toastStore';
import { api, ApiError } from '@/lib/api';
import { hasAiConsent } from '@/lib/ai/consent';
import i18n from '@/lib/i18n';
import type { AIAnomaly, AIBrainProfile, AIInsight, MorningBrief } from '@/lib/types';
import { handleUpgradeRequired, isUpgradeRequired } from '@/lib/billing/upgradePrompt';
import { recordFeatureUse } from '@/lib/feedback/featureUse';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';
import { useMounted } from '@/lib/useMounted';
import { isAnomalies, isAnswer, isInsights, isMorningBrief, isProfile } from './aiShapes';
import { readInSession } from './session';

/** The signed in session, to read by. `clear` runs in the render that sees it change, so the
 *  last account's answer goes before the new read, as for useEnergyWeek. */
function useReadSession(clear: () => void): number {
  const session = useSyncExternalStore(subscribe, queueSession);
  const [readIn, setReadIn] = useState(session);
  if (readIn !== session) {
    setReadIn(session);
    clear();
  }
  return session;
}

/** Today's morning brief, or null when there's none / not enough data. Marks it
 *  shown (best-effort) once fetched. Fetches NOTHING until the one-time
 *  third-party-AI consent has been given (5.1.2(i)) — the card renders null. */
export function useMorningBrief(): { brief: MorningBrief | null; loading: boolean; isError: boolean } {
  const [brief, setBrief] = useState<MorningBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const session = useReadSession(() => {
    setBrief(null);
    setLoading(true);
    setIsError(false);
  });

  useEffect(() => {
    let active = true;
    // The consent is read in the session too: one account's never fetches another's brief.
    readInSession(hasAiConsent(), (ok) => typeof ok === 'boolean')
      .then((ok) => {
        if (!ok || !active) return null;
        return readInSession(api.ai.getMorningBrief(), isMorningBrief);
      })
      .then((b) => {
        if (!active || !b) return;
        setBrief(b);
        void api.ai.markBriefShown(b.id); // best-effort, no-op today
      })
      .catch(() => {
        if (active) setIsError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session]);

  return { brief, loading, isError };
}

type DismissType = 'insight' | 'anomaly';

const sessionGuard = () => ownerGuard(queueSession);

/** The combined insights + anomalies feed with optimistic dismissal.
 *  `refetch` reads the feed again, e.g. from a failed read's Retry. */
export function useInsights(): {
  insights: AIInsight[];
  anomalies: AIAnomaly[];
  loading: boolean;
  isError: boolean;
  dismiss: (id: string, type: DismissType) => void;
  refetch: () => void;
} {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [anomalies, setAnomalies] = useState<AIAnomaly[]>([]);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  // Bumped by refetch to run the read again.
  const [attempt, setAttempt] = useState(0);
  const session = useReadSession(() => {
    setInsights([]);
    setAnomalies([]);
    setLoading(true);
    setIsError(false);
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      readInSession(api.ai.getInsights(), isInsights),
      readInSession(api.ai.getAnomalies(), isAnomalies),
    ])
      .then(([ins, ano]) => {
        if (!active) return;
        setInsights(ins);
        setAnomalies(ano);
        setIsError(false);
      })
      .catch(() => {
        if (!active) return;
        setInsights([]);
        setAnomalies([]);
        setIsError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  // One guard per id, as AnomalyBanner's per session: a second dismiss of the same id, in
  // the same frame or while its request is in flight, sends nothing; another id still sends.
  // ponytail: one small entry per dismissed id for the hook's life; prune if feeds grow large.
  const [guards] = useState(() => new Map<string, ReturnType<typeof sessionGuard>>());

  const dismiss = useCallback(
    (id: string, type: DismissType) => {
      // Optimistic local removal, then fire the API call (swallowing failures).
      if (type === 'insight') setInsights((prev) => prev.filter((i) => i.id !== id));
      else setAnomalies((prev) => prev.filter((a) => a.id !== id));
      const key = `${type}:${id}`;
      const once = guards.get(key) ?? sessionGuard();
      guards.set(key, once);
      void once(queueSession(), () =>
        (type === 'insight' ? api.ai.dismissInsight(id) : api.ai.dismissAnomaly(id)).then(
          () => undefined,
          () => undefined,
        ),
      );
    },
    [guards],
  );

  return { insights, anomalies, loading, isError, dismiss, refetch };
}

/** The learned brain profile, with an explicit not-enough-data flag.
 *  `refetch` reads it again, e.g. from a failed read's Retry. */
export function useBrainProfile(): {
  profile: AIBrainProfile | null;
  loading: boolean;
  notEnoughData: boolean;
  isError: boolean;
  refetch: () => void;
} {
  const [profile, setProfile] = useState<AIBrainProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  // Bumped by refetch to run the read again.
  const [attempt, setAttempt] = useState(0);
  const session = useReadSession(() => {
    setProfile(null);
    setLoading(true);
    setIsError(false);
  });

  useEffect(() => {
    let active = true;
    readInSession(api.ai.getProfile(), isProfile)
      .then((p) => {
        if (!active) return;
        setProfile(p);
        setIsError(false);
      })
      .catch(() => {
        if (active) setIsError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt, session]);

  const refetch = useCallback(() => {
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  const notEnoughData = profile === null || profile.not_enough_data === true;
  return { profile, loading, notEnoughData, isError, refetch };
}

/** One-shot AI query. ask() resolves to the answer text or a friendly message, '' when
 *  there is no answer, or null when the Pro gate or the daily AI limit refused the question,
 *  so the caller can keep it to resend. `unavailable` turns on for the daily limit, a 503
 *  (with the server's message as the answer) and any other error, but not a Pro refusal. */
export function useAIQuery(): {
  ask: (question: string) => Promise<string | null>;
  loading: boolean;
  unavailable: boolean;
} {
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const mounted = useMounted();

  const ask = useCallback(async (question: string): Promise<string | null> => {
    if (mounted.current) {
      setLoading(true);
      setUnavailable(false);
    }
    try {
      const res = await readInSession(api.ai.query(question, 'ai-query'), isAnswer);
      if (res.state === 'not_enough_data') {
        return i18n.t('aiQuery.notEnoughData');
      }
      if (res.answer) recordFeatureUse('ai_insights');
      return res.answer ?? '';
    } catch (e) {
      // 402 = the server's entitlement gate refused: present the paywall rather
      // than the "AI unavailable" state, which would be a lie. A screen already
      // closed opens nothing: not the paywall, the consent screen or a toast.
      if (isUpgradeRequired(e)) {
        if (mounted.current) await handleUpgradeRequired(e);
        return null;
      }
      // 403 ai_consent_required = the server has no AI-partner consent on
      // record for this user. Not an outage, and not something to pay for:
      // open the consent screen and let them decide.
      if (e instanceof ApiError && e.status === 403) {
        // Lazy require, as in consent.ts: the node-env jest suites import this
        // module, and expo-router (behind nav) must not load at module scope.
        const { navigate } = require('@/lib/nav') as typeof import('@/lib/nav');
        if (mounted.current) navigate('/ai-consent');
        return i18n.t('aiQuery.consentNeeded');
      }
      // 429 ai_daily_limit_reached = today's AI allowance is used up. The
      // server's message says when it resets; show it as scan.ts does, keep
      // the unavailable state under it, and return null so the question is kept.
      if (e instanceof ApiError && e.code === 'ai_daily_limit_reached') {
        if (mounted.current) {
          showToast({ message: e.message, tone: 'info' });
          setUnavailable(true);
        }
        return null;
      }
      // 503 carries the server's own explanation ("could not verify your
      // subscription — try again shortly"). Surfacing the generic unavailable
      // state instead discarded a message that told the user what to do.
      if (e instanceof ApiError && e.status === 503) {
        if (mounted.current) setUnavailable(true);
        return e.message || '';
      }
      if (mounted.current) setUnavailable(true);
      return '';
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [mounted]);

  return { ask, loading, unavailable };
}
