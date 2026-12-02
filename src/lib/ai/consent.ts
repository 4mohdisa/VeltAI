// Third-party-AI consent (guideline 5.1.2(i)): personal data may not be shared
// with third-party AI without disclosure AND explicit permission. One
// acknowledgment covers both processors; until it is given, no scan upload
// happens and no AI endpoint is fetched. The stored record names the account that
// answered and counts for no other; it is cleared on sign-out too (resetRegistry).
//
// The acknowledgment is recorded on the SERVER as well as the device. A device
// flag cannot gate the backend's 6-hour rebuild sweep, which marshals the
// user's logs and sends them to the AI provider (Google Gemini by default)
// with no device involved — so the
// server keeps its own record and refuses (403 ai_consent_required) without it.
import { getItem, setItem } from '@/lib/storage/secureStore';
import { api } from '@/lib/api';
import { CLERK_PUBLISHABLE_KEY } from '@/lib/auth/clerkEnv';
import { isNumber, isText, withFields } from '@/lib/data/gymShapes';
import { storeInSession } from '@/lib/data/session';
import { queueAccount, queueSession } from '@/lib/offline/queue';

export const AI_CONSENT_KEY = 'lume.aiConsent';
/** The version of the disclosure answered; goes up when its text changes. */
const CONSENT_VERSION = 1;
/** The owner in local dev auth mode, which has no Clerk user. Never a Clerk user id. */
const LOCAL_OWNER = 'local';

type Consent = { owner: string; isGiven: boolean; at: string; version: number };

// undefined until it is read; null when there is none.
let cached: Consent | null | undefined;
let reconciledFor: string | undefined;

let changes = 0;
const listeners = new Set<() => void>();

function answerWith(answer: Consent | null | undefined): void {
  cached = answer;
  changes += 1;
  listeners.forEach((listener) => listener());
}

/** Goes up each time consent is given or withdrawn, for a screen to ask again (hasAiConsent). */
export const aiConsentChanges = (): number => changes;

/** Subscribe to consent given or withdrawn. An account change is the queue's to tell. */
export function subscribeAiConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const currentOwner = (): string | undefined => queueAccount() ?? (CLERK_PUBLISHABLE_KEY ? undefined : LOCAL_OWNER);

const isConsent = withFields({ owner: isText, isGiven: (v) => typeof v === 'boolean', at: isText, version: isNumber });

/** The stored record, or null: nothing stored, or the old '1' that names no owner. */
function parse(stored: string | null): Consent | null {
  try {
    const value: unknown = JSON.parse(stored ?? 'null');
    return isConsent(value) ? (value as Consent) : null;
  } catch {
    return null;
  }
}

/** Stores the answer once the server has it: whether the device record was saved. Undefined
 *  when its user has left before the server answered, and nothing is stored, or before the
 *  device record was saved; a failure is dropped with it.
 *  When it was not saved, a yes is undone and a no still holds for this run. */
async function record(request: Promise<unknown>, isGiven: boolean): Promise<boolean | undefined> {
  const startedIn = queueSession();
  let saving: Promise<boolean> | undefined;
  await storeInSession(request, () => {
    const owner = currentOwner();
    if (owner === undefined) return;
    const before = cached;
    const answer = { owner, isGiven, at: new Date().toISOString(), version: CONSENT_VERSION };
    if (isGiven) reconciledFor = owner; // the server has this yes, so hasAiConsent need not send it again
    answerWith(answer);
    saving = setItem(AI_CONSENT_KEY, JSON.stringify(answer)).then((isSaved) => {
      if (!isSaved && isGiven && cached === answer) answerWith(before);
      return isSaved;
    });
  });
  const isSaved = await saving;
  return queueSession() === startedIn ? isSaved : undefined;
}

export async function hasAiConsent(): Promise<boolean> {
  if (cached === undefined) {
    const stored = parse(await getItem(AI_CONSENT_KEY));
    if (cached === undefined) cached = stored;
  }
  // Asked after the read: at launch the account is set while it runs.
  const owner = currentOwner();
  if (!cached?.isGiven || cached.owner !== owner) return false;
  if (reconciledFor !== owner) {
    reconciledFor = owner;
    // Self-heal the offline-consent desync (audit 2026-08-06): accepting the
    // disclosure while offline stored the device flag but never the server
    // record, 403-locking every AI feature indefinitely. Re-assert once per
    // launch — the server write is idempotent (COALESCE keeps the first date).
    // A failed re-assert (offline launch) is tried again on the next check.
    void api.ai.setConsent().catch(() => {
      if (reconciledFor === owner) reconciledFor = undefined;
    });
  }
  return true;
}

/** The server has the withdrawal and the device record of it was not saved. */
export class WithdrawalNotSavedError extends Error {
  constructor() {
    super('withdrawal not saved');
    this.name = 'WithdrawalNotSavedError';
  }
}

/** Withdraw consent (Settings → Privacy — guideline 5.1.2 requires a way out).
 *  Server record FIRST: it is what gates the backend's own 6-hour sweep, so
 *  clearing only the device flag would stop the UI while the server kept
 *  sending. Throws when the server cannot be reached, and WithdrawalNotSavedError when the
 *  device record is not saved (a restart would consent again) — the caller surfaces it rather than
 *  pretending the withdrawal took effect. False when the user who
 *  withdrew has left before it is stored; a failure is dropped with it. */
export async function revokeAiConsent(): Promise<boolean> {
  const isSaved = await record(api.ai.revokeConsent(), false);
  if (isSaved === false) throw new WithdrawalNotSavedError();
  return isSaved === true;
}

/** The consent screen's accept: the server record FIRST, so a failure throws
 *  and the screen can offer a retry instead of a device flag the server would
 *  still refuse. False when the user who answered has left before it is stored, or
 *  the device record is not saved. */
export async function acceptAiConsent(): Promise<boolean> {
  return (await record(api.ai.setConsent(), true)) === true;
}

/** Sign-out / tests: forget the in-memory cache (the persisted key is removed
 *  by resetRegistry). */
export function __resetAiConsentCache(): void {
  cached = undefined;
  reconciledFor = undefined;
}
