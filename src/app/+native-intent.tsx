// A link that launches the app opens the launch gate (src/app/index.tsx), never the
// screen it names: no other screen resolves the auth machine, so behind one a 401 and
// the 30 minute check would do nothing. A link to a running app opens its screen,
// except an onboarding step the resume rules refuse (Done, or the paywall with no
// account): that one goes to the gate too.
import type { NativeIntent } from 'expo-router';

import { isClerkEnabled } from '@/lib/auth/clerkEnv';
import { queueAccount } from '@/lib/offline/queue';
import { ONBOARDING_ROOT, resumeTarget } from '@/lib/onboarding/resume';

/** The step a link names, from lume://onboarding/<step> or https://<host>/onboarding/<step>. */
const ONBOARDING_STEP = /(?:^|\/)onboarding\/([^/]+)\/?$/;

export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ path, initial }) => {
  if (initial) return '/';
  const name = ONBOARDING_STEP.exec(path.split(/[?#]/)[0])?.[1];
  if (!name) return path;
  const step = `${ONBOARDING_ROOT}/${name}`;
  // As the launch gate: with no Clerk key the build has no sign-in and counts as signed in.
  const signedIn = !isClerkEnabled() || queueAccount() !== undefined;
  return resumeTarget(step, signedIn) === step ? path : '/';
};
