module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.js"],
  forceExit: true,
  detectOpenHandles: true,
  testTimeout: 120000,
  setupFiles: ["<rootDir>/tests/setupEnv.js"],
};
