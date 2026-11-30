// A link that launches the app opens the launch gate (src/app/index.tsx), never the
// screen it names: no other screen resolves the auth machine, so behind one a 401 and
// the 30 minute check would do nothing. A link to a running app opens its screen.
import type { NativeIntent } from 'expo-router';

export const redirectSystemPath: NonNullable<NativeIntent['redirectSystemPath']> = ({ path, initial }) =>
  initial ? '/' : path;
