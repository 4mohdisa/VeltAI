// The node test environment in a fixed time zone, whatever the machine's. Name the zone in
// the test file's docblock: @jest-environment-options {"timeZone": "Australia/Adelaide"}
const { TestEnvironment } = require('jest-environment-node');

module.exports = class TimeZoneEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context);
    this.zone = config.projectConfig.testEnvironmentOptions.timeZone;
  }

  async setup() {
    await super.setup();
    this.machineZone = process.env.TZ;
    process.env.TZ = this.zone;
  }

  async teardown() {
    if (this.machineZone === undefined) delete process.env.TZ;
    else process.env.TZ = this.machineZone;
    await super.teardown();
  }
};
