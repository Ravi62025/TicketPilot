import js from "@eslint/js";
import globals from "globals";
import reactPlugin from "eslint-plugin-react";
import reactHooksPlugin from "eslint-plugin-react-hooks";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.browser,
      },
    },
    settings: {
      react: {
        version: "18",
        jsxRuntime: "automatic",
      },
    },
    plugins: {
      react: reactPlugin,
      "react-hooks": reactHooksPlugin,
    },
    rules: {
      // Errors
      "no-undef": "error",
      "react/jsx-no-undef": "error",
      "react/jsx-key": "error",
      "react/jsx-uses-vars": "error",
      "react-hooks/rules-of-hooks": "error",
      // Warnings
      "no-unused-vars": "warn",
      "react-hooks/exhaustive-deps": "warn",
      // Turn off
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
    },
  },
];
