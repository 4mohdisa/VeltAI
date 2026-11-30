// jest-expo's babel-jest transform, with the React Compiler on when app.json turns it on.
// Metro tells babel-preset-expo through Babel's caller, and jest-expo does not; the
// compiler's own options stay in the preset. package.json uses this for app source only:
// tests and their mocks are not app code, and the compiler breaks jest.mock factories.
const { createTransformer } = require('babel-jest').default;
const { transform } = require('jest-expo/jest-preset');

const { reactCompiler } = require('../app.json').expo.experiments;

const [, options] = transform['\\.[jt]sx?$'];

module.exports = createTransformer({ ...options, caller: { ...options.caller, supportsReactCompiler: reactCompiler } });
