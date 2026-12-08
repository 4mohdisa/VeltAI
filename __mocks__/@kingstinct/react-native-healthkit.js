// HealthKit's native module does not exist under jest, and the package ships
// untranspiled TypeScript. Jest picks this up automatically for the node_modules
// package (root __mocks__ dir), so the root layout can connect HealthKit at start.
// Here Health is unavailable, as on a build without HealthKit; a test that needs
// it mocks this package itself or plugs a fake in through __setNativeModule.
module.exports = {
  isHealthDataAvailable: () => false,
  requestAuthorization: async () => false,
  queryStatisticsForQuantity: async () => ({ sources: [] }),
  queryQuantitySamples: async () => [],
  queryWorkoutSamples: async () => [],
  WorkoutActivityType: {},
};
