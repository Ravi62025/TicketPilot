const globals = require("globals");

module.exports = [
  {
    files: ["src/**/*.js", "*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: {
        ...globals.node,
        __filename: "readonly",
        __dirname: "readonly",
        require: "readonly",
        module: "readonly",
        process: "readonly",
        console: "readonly",
        Buffer: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
      },
    },
    rules: {
      // Errors
      "no-undef": "error",
      "no-unused-vars": [
        "error",
        { varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_", argsIgnorePattern: "^_" },
      ],
      "no-console": "off",
      "no-process-env": "off",
    },
  },
];
