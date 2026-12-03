// Reanimated's native worklets runtime does not exist under jest. Jest picks
// this up automatically for the node_modules package (root __mocks__ dir), so
// the onboarding screens' progress dots and card entrances render as plain
// views instead of throwing WorkletsError at import time. The library's own mock
// has no useReducedMotion (read by Skeleton and StreakFlame); it reports motion on,
// as a device with Reduce Motion off does.
module.exports = { ...require('react-native-reanimated/mock'), useReducedMotion: () => false };
